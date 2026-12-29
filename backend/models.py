

from sqlalchemy import (
    Column,
    String,
    Boolean,
    Integer,
    ForeignKey,
    DateTime
)

from sqlalchemy.orm import relationship
from datetime import datetime, timezone

from database import Base

class GroupModel(Base):
    __tablename__ = "groups"

    id = Column(String, primary_key=True)
    title = Column(String, nullable=False)
    expanded = Column(Boolean, default=True)
    position = Column(Integer, nullable=False)

    user_id = Column(
        String,
        ForeignKey("users.id", name="fk_groups_user_id"),
        nullable=False,
        index=True
    )

    user = relationship(
        "UserModel",
        back_populates="groups"
    )

    tasks = relationship(
        "TaskModel",
        back_populates="group",
        cascade="all, delete-orphan",
        order_by="TaskModel.position"
    )


class TaskModel(Base):
    __tablename__ = "tasks"

    id = Column(String, primary_key=True)

    group_id = Column(
        String,
        ForeignKey("groups.id", ondelete="CASCADE"),
        nullable=False
    )

    title = Column(String, nullable=False)
    completed = Column(Boolean, default=False)
    position = Column(Integer, nullable=False)

    group = relationship(
        "GroupModel",
        back_populates="tasks"
    )


class UserModel(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)

    token_version = Column(
        Integer,
        default=0,
        server_default="0",
        nullable=False
    )

    groups = relationship(
        "GroupModel",
        back_populates="user"
    )

    password_resets = relationship(
        "PasswordResetModel",
        back_populates="user",
        cascade="all, delete-orphan"
    )

    

class PasswordResetModel(Base):

    __tablename__ = "password_resets"

    id = Column(String, primary_key=True)

    user_id = Column(
        String,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    token_hash = Column(
        String(64),
        unique=True,
        nullable=False
    )

    expires_at = Column(
        DateTime(timezone=True),
        nullable=False
    )

    used = Column(
        Boolean,
        default=False,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    user = relationship(
        "UserModel",
        back_populates="password_resets"
    )