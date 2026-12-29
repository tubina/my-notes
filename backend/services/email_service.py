import os
import ssl
import smtplib

from email.message import EmailMessage
from dotenv import load_dotenv
from urllib.parse import urlencode

load_dotenv("/app/.env")


def send_email(to: str, subject: str, body: str):

    message = EmailMessage()

    message["From"] = os.environ["SMTP_FROM"]
    message["To"] = to
    message["Subject"] = subject

    message.set_content(body)

    with smtplib.SMTP(
        os.environ["SMTP_HOST"],
        int(os.getenv("SMTP_PORT", "587")),
        timeout=10
    ) as server:

        server.starttls(context=ssl.create_default_context())

        server.login(
            os.environ["SMTP_USER"],
            os.environ["SMTP_PASSWORD"]
        )

        server.send_message(message)


def send_password_reset_email(email: str, token: str):

    frontend_url = os.environ["FRONTEND_URL"].rstrip("/")

    query = urlencode({"token": token})

    reset_link = f"{frontend_url}/reset-password?{query}"

    subject = "My Notion - Recuperação de senha"

    body = f"""
Olá!

Recebemos uma solicitação para redefinir sua senha.

Acesse o link abaixo:

{reset_link}

Este link é válido por 15 minutos.

Caso não tenha solicitado a recuperação,
ignore este e-mail.

Equipe My Notion
"""

    send_email(email, subject, body)