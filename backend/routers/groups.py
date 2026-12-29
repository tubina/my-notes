from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select, func

from database import get_db
from models import GroupModel, UserModel
from schemas import GroupCreate, GroupSchema, GroupUpdate
from dependencies import get_current_user


router = APIRouter(prefix="/groups", tags=["Groups"])


# Buscar grupos
@router.get("", response_model=list[GroupSchema])
def get_groups(
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    statement = (
        select(GroupModel)
        .options(selectinload(GroupModel.tasks))
        .where(GroupModel.user_id == current_user.id)
        .order_by(GroupModel.position)
    )

    groups = db.scalars(statement).all()

    return groups


# Criar grupo
@router.post("", response_model=GroupSchema, status_code=201)
def create_group(
    data: GroupCreate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    last_position = db.scalar(
        select(func.max(GroupModel.position))
        .where(GroupModel.user_id == current_user.id)
    )

    group = GroupModel(
        id=data.id,
        title=data.title,
        expanded=data.expanded,
        position=0 if last_position is None else last_position + 1,
        user_id=current_user.id
    )

    db.add(group)
    db.commit()
    db.refresh(group)

    return group


# Atualizar grupo
@router.patch("/{group_id}", response_model=GroupSchema)
def update_group(
    group_id: str,
    data: GroupUpdate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    group = db.scalar(
        select(GroupModel).where(
            GroupModel.id == group_id,
            GroupModel.user_id == current_user.id
        )
    )

    if group is None:
        raise HTTPException(
            status_code=404,
            detail="Grupo não encontrado"
        )

    updates = data.model_dump(
        exclude_unset=True,
        exclude_none=True
    )

    for key, value in updates.items():
        setattr(group, key, value)

    db.commit()
    db.refresh(group)

    return group


# Excluir grupo
@router.delete("/{group_id}", status_code=204)
def delete_group(
    group_id: str,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    group = db.scalar(
        select(GroupModel).where(
            GroupModel.id == group_id,
            GroupModel.user_id == current_user.id
        )
    )

    if group is None:
        raise HTTPException(
            status_code=404,
            detail="Grupo não encontrado"
        )

    db.delete(group)
    db.commit()