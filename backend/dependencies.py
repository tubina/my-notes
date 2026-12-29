from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jwt.exceptions import InvalidTokenError

from database import get_db
from models import UserModel
from security import decode_access_token


bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
):

    credentials_exception = HTTPException(
        status_code=401,
        detail="Token inválido ou expirado",
        headers={"WWW-Authenticate": "Bearer"}
    )

    if not credentials:
        raise credentials_exception

    try:
        payload = decode_access_token(
            credentials.credentials
        )

        user_id = payload.get("sub")

        token_version = payload.get("token_version")

        if not user_id or type(token_version) is not int:
            raise credentials_exception

    except InvalidTokenError:
        raise credentials_exception

    user = db.get(UserModel, user_id)

    if not user:
        raise credentials_exception

    # Comparar as versões
    if user.token_version != token_version:
        raise credentials_exception

    return user