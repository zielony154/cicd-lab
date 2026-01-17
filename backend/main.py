import os
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import RedirectResponse
from starlette.middleware.sessions import SessionMiddleware
from authlib.integrations.starlette_client import OAuth

app = FastAPI()

# Sesja w cookie
app.add_middleware(
    SessionMiddleware,
    secret_key=os.environ.get('SESSION_SECRET', 'dev-secret-change-me')
)

oauth = OAuth()
oauth.register(
    name='google',
    client_id=os.environ.get('GOOGLE_CLIENT_ID'),
    client_secret=os.environ.get('GOOGLE_CLIENT_SECRET'),
    server_metadata_url='https://accounts.google.com/.well-known/openid-configuration',
    client_kwargs={'scope': 'openid email profile'},
)


@app.get('/health')
def health():
    return {'ok': True}


@app.get('/api/user')
def user(request: Request):
    if not request.session.get('user'):
        raise HTTPException(status_code=403, detail='Forbidden')
    return {'user': request.session['user']}


@app.get('/login')
async def login(request: Request):
    # Hardcoded redirect_uri - musi pasować do tego w Google Console
    redirect_uri = os.environ.get('OAUTH_REDIRECT_URI', 'http://localhost:8080/auth-callback')
    return await oauth.google.authorize_redirect(request, redirect_uri)


@app.get('/auth-callback')
async def auth_callback(request: Request):
    token = await oauth.google.authorize_access_token(request)
    userinfo = token.get('userinfo')
    if not userinfo:
        # Niektóre wersje authlib wymagają jawnego parsowania
        userinfo = await oauth.google.parse_id_token(request, token)
    request.session['user'] = {
        'email': userinfo.get('email'),
        'name': userinfo.get('name'),
    }
    return RedirectResponse(url='/')


@app.get('/logout')
def logout(request: Request):
    request.session.clear()
    return RedirectResponse(url='/')
