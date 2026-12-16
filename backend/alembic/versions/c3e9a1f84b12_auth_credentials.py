"""auth_credentials

Revision: c3e9a1f84b12
Revises: 7695d3729b43
"""

import sqlalchemy as sa

from alembic import op

revision = "c3e9a1f84b12"
down_revision = "7695d3729b43"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "auth_credentials",
        sa.Column("email", sa.String(length=320), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("reset_token_hash", sa.String(length=128), nullable=True),
        sa.Column("reset_expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("owner_id", sa.String(length=36), nullable=False),
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
        sa.UniqueConstraint("owner_id"),
    )
    op.create_index(op.f("ix_auth_credentials_email"), "auth_credentials", ["email"], unique=False)
    op.create_index(op.f("ix_auth_credentials_owner_id"), "auth_credentials", ["owner_id"], unique=False)


def downgrade():
    op.drop_index(op.f("ix_auth_credentials_owner_id"), table_name="auth_credentials")
    op.drop_index(op.f("ix_auth_credentials_email"), table_name="auth_credentials")
    op.drop_table("auth_credentials")
