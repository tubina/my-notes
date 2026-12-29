from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import select, func

from database import get_db
from models import GroupModel, TaskModel, UserModel
from schemas import TaskSchema, TaskCreate, TaskUpdate
from dependencies import get_current_user


router = APIRouter(tags=["Tasks"])


# Criar tarefa
@router.post(
    "/groups/{group_id}/tasks",
    response_model=TaskSchema,
    status_code=201
)
def create_task(
    group_id: str,
    data: TaskCreate,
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

    last_position = db.scalar(
        select(func.max(TaskModel.position))
        .where(TaskModel.group_id == group_id)
    )

    task = TaskModel(
        id=data.id,
        group_id=group_id,
        title=data.title,
        completed=data.completed,
        position=0 if last_position is None else last_position + 1
    )

    db.add(task)
    db.commit()
    db.refresh(task)

    return task


# Atualizar tarefa
@router.patch(
    "/tasks/{task_id}",
    response_model=TaskSchema
)
def update_task(
    task_id: str,
    data: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    task = db.scalar(
        select(TaskModel)
        .join(GroupModel)
        .where(
            TaskModel.id == task_id,
            GroupModel.user_id == current_user.id
        )
    )

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Tarefa não encontrada"
        )

    updates = data.model_dump(
        exclude_unset=True,
        exclude_none=True
    )

    for key, value in updates.items():
        setattr(task, key, value)

    db.commit()
    db.refresh(task)

    return task


# Excluir tarefa
@router.delete(
    "/tasks/{task_id}",
    status_code=204
)
def delete_task(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    task = db.scalar(
        select(TaskModel)
        .join(GroupModel)
        .where(
            TaskModel.id == task_id,
            GroupModel.user_id == current_user.id
        )
    )

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Tarefa não encontrada"
        )

    db.delete(task)
    db.commit()