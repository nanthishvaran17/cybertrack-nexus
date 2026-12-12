"""add_department_settings

Revision ID: a1b2c3d4e5f6
Revises: 73a856a88122
Create Date: 2026-12-12 10:55:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, None] = '73a856a88122'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'department_settings',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('department_id', sa.UUID(), nullable=False),
        sa.Column('academic_year', sa.String(length=32), nullable=False, server_default='2026-2027'),
        sa.Column('min_thm_rooms', sa.Integer(), nullable=False, server_default='25'),
        sa.Column('min_leetcode', sa.Integer(), nullable=False, server_default='100'),
        sa.Column('min_certificates', sa.Integer(), nullable=False, server_default='2'),
        sa.Column('auto_flag_days', sa.Integer(), nullable=False, server_default='14'),
        sa.Column('sync_frequency_hours', sa.Integer(), nullable=False, server_default='6'),
        sa.Column('webhook_ingestion_token', sa.String(length=128), nullable=False),
        sa.Column('updated_by', sa.UUID(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['department_id'], ['departments.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['updated_by'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('department_id'),
    )


def downgrade() -> None:
    op.drop_table('department_settings')
