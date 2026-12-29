from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from schemas import UserCreate, UserSchema, UserLogin, TokenSchema
from security import hash_password, verify_password, create_access_token

from database import get_db
from models import UserModel, PasswordResetModel
from schemas import UserCreate, UserSchema, ForgotPasswordSchema, MessageSchema
from security import hash_password
from dependencies import get_current_user
from security import (
    create_password_reset_token,
    hash_reset_token
)  
from schemas import ResetPasswordSchema
from security import hash_password

from services.email_service import send_password_reset_email

router = APIRouter(
    prefix = "/auth",
    tags = ["auth"]
)

@router.get("/test")
def test():
    return {"message": "Authentication funcionando!"}

@router.post("/register")
def register(data: UserCreate,db: Session = Depends(get_db)
):
    user = db.scalar(
        select(UserModel).where(
            UserModel.email == data.email
        )
    )

    if user is not None:
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    new_user = UserModel(
        id=str(uuid4()),
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password)
    )
    db.add(new_user)
    
    try: 
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Error creating user"
        )

    db.refresh(new_user)
    return new_user

 
@router.post("/login", response_model=TokenSchema)
def login(data: UserLogin,db: Session = Depends(get_db)
):
    user = db.scalar(
        select(UserModel).where(
            UserModel.email == data.email
        )
    )

    if user is None or not verify_password(
        data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Email ou senha incorretos"
        )

    token = create_access_token(
        user.id,
        user.token_version
    )

    return {
        "access_token": token,
        "token_type": "bearer"
    }


@router.get("/me", response_model=UserSchema)
def me(current_user: UserModel = Depends(get_current_user)
):
    return current_user


@router.post("/forgot-password", response_model=MessageSchema)
def forgot_password(
    data: ForgotPasswordSchema,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):

    message = (
        "Se o e-mail estiver cadastrado, "
        "você receberá um link de recuperação."
    )

    # Buscar usuário
    user = db.scalar(
        select(UserModel)
        .where(UserModel.email == data.email)
        .with_for_update()
    )

    if not user:
        return {"message": message}

    # Invalidar tokens anteriores
    db.execute(
        update(PasswordResetModel)
        .where(
            PasswordResetModel.user_id == user.id,
            PasswordResetModel.used == False
        )
        .values(used=True)
    )

    # Gerar token
    token = create_password_reset_token()

    token_hash = hash_reset_token(token)

    # Definir validade
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)

    # Criar registro
    password_reset = PasswordResetModel(
        id=str(uuid4()),
        user_id=user.id,
        token_hash=token_hash,
        expires_at=expires_at,
        used=False
    )

    email = user.email

    # Salvar no PostgreSQL
    db.add(password_reset)
    db.commit()

    # Enviar e-mail em segundo plano
    background_tasks.add_task(
        send_password_reset_email,
        email,
        token
    )

    return {"message": message}


@router.post("/reset-password", response_model=MessageSchema)
def reset_password(
    data: ResetPasswordSchema,
    db: Session = Depends(get_db)
):

    token_hash = hash_reset_token(data.token)

    # Localizar a solicitação
    password_reset = db.scalar(
        select(PasswordResetModel)
        .where(
            PasswordResetModel.token_hash == token_hash
        )
    )

    if not password_reset:
        raise HTTPException(
            status_code=400,
            detail="Token inválido ou expirado"
        )

    # Bloquear o usuário durante a transação
    user = db.scalar(
        select(UserModel)
        .where(UserModel.id == password_reset.user_id)
        .with_for_update()
    )

    # Atualizar o objeto com os dados atuais do banco
    db.refresh(password_reset)

    # Verificar validade do token
    if (
        not user
        or password_reset.used
        or password_reset.expires_at <= datetime.now(timezone.utc)
    ):
        raise HTTPException(
            status_code=400,
            detail="Token inválido ou expirado"
        )

    # Atualizar a senha
    user.password_hash = hash_password(data.password)

    user.token_version += 1

    # Invalidar todas as solicitações desse usuário
    db.execute(
        update(PasswordResetModel)
        .where(
            PasswordResetModel.user_id == user.id
        )
        .values(used=True)
    )

    db.commit()

    return {
        "message": "Senha alterada com sucesso"
    }  
    