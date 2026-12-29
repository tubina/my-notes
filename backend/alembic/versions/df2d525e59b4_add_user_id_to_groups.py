"""add user_id to groups

Revision ID: df2d525e59b4
Revises: 3b7781318faf
Create Date: 2026-12-25 21:15:37.321952

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'df2d525e59b4'
down_revision: Union[str, Sequence[str], None] = '3b7781318faf'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:

    op.add_column(
        'groups',
        sa.Column('user_id', sa.String(), nullable=True)
    )

    op.create_index(
        op.f('ix_groups_user_id'),
        'groups',
        ['user_id'],
        unique=False
    )

    op.create_foreign_key(
        'fk_groups_user_id',
        'groups',
        'users',
        ['user_id'],
        ['id']
    )


def downgrade() -> None:

    op.drop_constraint(
        'fk_groups_user_id',
        'groups',
        type_='foreignkey'
    )

    op.drop_index(
        op.f('ix_groups_user_id'),
        table_name='groups'
    )

    op.drop_column('groups', 'user_id')
