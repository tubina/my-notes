from pydantic import BaseModel, ConfigDict, Field, EmailStr


class TaskSchema(BaseModel):

    id: str
    title: str
    completed: bool = False
    position: int

    model_config = ConfigDict(from_attributes=True)


class GroupSchema(BaseModel):

    id: str
    title: str
    expanded: bool = True
    position: int

    tasks: list[TaskSchema] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class GroupCreate(BaseModel):
    id: str
    title: str
    expanded: bool = True


class GroupUpdate(BaseModel):
    title: str | None = None
    expanded: bool | None = None
    position: int | None = None

class TaskCreate(BaseModel):
    id: str
    title: str
    completed: bool = False

class TaskUpdate(BaseModel):
    title: str | None = None
    completed: bool | None = None
    position: int | None = None


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=255)

class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserSchema(BaseModel):
    id: str 
    name: str
    email: EmailStr

    model_config = ConfigDict(from_attributes=True)

class TokenSchema(BaseModel):
    access_token: str
    token_type: str = "bearer"



class ForgotPasswordSchema(BaseModel):
    email: EmailStr = Field(max_length=255)


class ResetPasswordSchema(BaseModel):
    token: str = Field(min_length=43, max_length=43)
    password: str = Field(min_length=8, max_length=128)


class MessageSchema(BaseModel):
    message: str