import os
from typing import Optional
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from sqlalchemy import select
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from database import create_tables, settings

# ─── Sentry (error tracking) ──────────────────────────────────────────────────
# Configure SENTRY_DSN env var em produção pra ativar.
_SENTRY_DSN = os.getenv("SENTRY_DSN", "").strip()
if _SENTRY_DSN:
    import sentry_sdk
    from sentry_sdk.integrations.fastapi import FastApiIntegration
    from sentry_sdk.integrations.sqlalchemy import SqlalchemyIntegration
    sentry_sdk.init(
        dsn=_SENTRY_DSN,
        traces_sample_rate=float(os.getenv("SENTRY_TRACES_SAMPLE_RATE", "0.1")),
        profiles_sample_rate=float(os.getenv("SENTRY_PROFILES_SAMPLE_RATE", "0.1")),
        environment=os.getenv("RAILWAY_ENVIRONMENT_NAME", "production"),
        integrations=[FastApiIntegration(), SqlalchemyIntegration()],
        send_default_pii=False,  # LGPD-friendly: nao envia user_id, email etc por padrao
    )

# ─── Rate Limiting ────────────────────────────────────────────────────────────
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["300/minute"],  # default por IP — generoso, evita abuse simples
    storage_uri=os.getenv("RATE_LIMIT_REDIS_URL", "memory://"),
)
from routers import (
    auth_router,
    feedback,
    push,
    pets,
    breeds,
    vaccines,
    exams,
    anamnesis,
    routines,
    gamification,
    reminders,
    search,
    vet_portal,
    ai_chat,
    lost_pet,
    innovations,
    walks,
    notifications,
    billing,
    exports,
    expenses,
    heat_cycles,
    admin_stats,
    events,
    growth,
    protections,
    support,
    admin_live,
    crm,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # SEGURANÇA: refuse-to-boot se config insegura em produção
    is_prod = os.getenv("RAILWAY_ENVIRONMENT_NAME") == "production"
    if is_prod:
        if "change-in-production" in (settings.SECRET_KEY or "") or len(settings.SECRET_KEY or "") < 32:
            raise RuntimeError(
                "SECRET_KEY inseguro em produção. Configure SECRET_KEY (>=32 chars, gerado aleatoriamente) "
                "nas variáveis de ambiente do Railway."
            )
        # CORS sem localhost em prod
        bad_origins = [o for o in ALLOWED_ORIGINS if "localhost" in o or "127.0.0.1" in o]
        if bad_origins:
            print(f"⚠️ AVISO: CORS contém origens locais em produção: {bad_origins}")

    await create_tables()

    from seed import seed_breeds, seed_challenges
    from database import AsyncSessionLocal
    async with AsyncSessionLocal() as session:
        await seed_breeds(session)
        await seed_challenges(session)

    upload_dir = settings.UPLOAD_DIR
    for subdir in ["pets", "vaccines", "exams", "avatars"]:
        os.makedirs(os.path.join(upload_dir, subdir), exist_ok=True)

    print(f"PetLife backend iniciado na porta {settings.PORT}")
    yield
    print("PetLife backend encerrado.")


app = FastAPI(
    title="PetLife API",
    description=(
        "Sistema completo de gestão de saúde para pets com IA. "
        "Gerencie vacinas, exames, anamneses, rotinas de passeio e mais."
    ),
    version="1.2.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:3030,http://127.0.0.1:3030,http://localhost:3000,http://127.0.0.1:3000").split(",")

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

upload_dir = settings.UPLOAD_DIR
os.makedirs(upload_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=upload_dir), name="uploads")

app.include_router(auth_router.router)
app.include_router(pets.router)
app.include_router(breeds.router)
app.include_router(vaccines.router)
app.include_router(exams.router)
app.include_router(anamnesis.router)
app.include_router(routines.router)
app.include_router(gamification.router)
app.include_router(reminders.router)
app.include_router(search.router)
app.include_router(vet_portal.router)
app.include_router(ai_chat.router)
app.include_router(lost_pet.router)
app.include_router(innovations.router)
app.include_router(walks.router)
app.include_router(notifications.router)
app.include_router(billing.router)
app.include_router(billing.webhook_router)
app.include_router(exports.router)
app.include_router(expenses.router)
app.include_router(heat_cycles.router)
app.include_router(heat_cycles.upcoming_router)
app.include_router(push.router)
app.include_router(admin_stats.router)
app.include_router(events.router)
app.include_router(growth.router)
app.include_router(protections.router)
app.include_router(support.router)
app.include_router(feedback.router)
app.include_router(admin_live.router)
app.include_router(crm.router)


@app.get("/public/lost/{pet_key}", tags=["Público"])
@limiter.limit("60/minute")
async def public_lost_pet_endpoint(request: Request, pet_key: str):
    """QR-tag físico na coleira aponta pra essa URL (código novo ou id antigo)."""
    return await lost_pet.public_lost_pet(pet_key)


@app.post("/public/lost/{pet_key}/found", tags=["Público"])
@limiter.limit("5/hour")
async def public_found_endpoint(request: Request, pet_key: str, data: lost_pet.FoundReport):
    """Quem escaneou o QR avisa o tutor (push + e-mail) sem ver o telefone dele."""
    return await lost_pet.public_found_report(pet_key, data)


@app.get("/", tags=["Status"])
async def root():
    return {
        "app": settings.APP_NAME,
        "version": "1.2.0",
        "status": "online",
        "docs": "/docs",
    }


@app.get("/public/wrapped/{pet_key}", tags=["Público"])
@limiter.limit("60/minute")
async def public_wrapped(request: Request, pet_key: str, year: Optional[int] = None):
    """Retrospectiva anual pública — sem login.

    A tela do Wrapped compartilhava /wrapped/{id}, que bate num endpoint
    autenticado: quem recebia o link caía num muro de login (HTTP 401). Era o
    conteúdo de maior carga emocional do app com o loop cortado no destino.

    Esta versão devolve só os NÚMEROS, sem chamar a IA — o endpoint privado
    segue gerando a narrativa para o dono. Assim a página pública é barata,
    determinística e não vira porta de abuso do modelo.

    Não expõe nada do tutor: nome do pet, raça e contadores do ano.
    """
    from datetime import datetime
    from sqlalchemy import func, extract, select as sel
    from sqlalchemy.orm import selectinload
    from database import AsyncSessionLocal
    from models import Pet, Vaccine, Exam, WalkSession, UserChallenge

    from fastapi import HTTPException
    ano = year or datetime.utcnow().year
    async with AsyncSessionLocal() as db:
        import public_links
        pet = await public_links.find_pet(db, pet_key, selectinload(Pet.breed))
        if not pet:
            raise HTTPException(status_code=404, detail="Pet não encontrado")
        pet_id = pet.id

        async def conta(modelo, campo_data, filtro_pet=True):
            cond = [extract("year", campo_data) == ano]
            if filtro_pet:
                cond.append(modelo.pet_id == pet_id)
            r = await db.execute(sel(func.count()).select_from(modelo).where(*cond))
            return int(r.scalar() or 0)

        vacinas = await conta(Vaccine, Vaccine.date_given)
        exames = await conta(Exam, Exam.date)
        passeios = await conta(WalkSession, WalkSession.started_at)

        # a coluna guarda METROS, não km
        m = await db.execute(
            sel(func.coalesce(func.sum(WalkSession.distance_meters), 0))
            .where(WalkSession.pet_id == pet_id,
                   extract("year", WalkSession.started_at) == ano)
        )
        km_total = round(float(m.scalar() or 0) / 1000, 1)

    return {
        "pet_name": pet.name,
        "species": pet.species.value if hasattr(pet.species, "value") else pet.species,
        "breed_name": pet.breed.name if pet.breed else "SRD",
        "year": ano,
        "title": f"O ano de {pet.name} em {ano}",
        "highlights": [
            {"emoji": "💉", "stat": vacinas, "label": "vacinas"},
            {"emoji": "🏥", "stat": exames, "label": "exames"},
            {"emoji": "🐾", "stat": passeios, "label": "passeios"},
            {"emoji": "📍", "stat": km_total, "label": "km percorridos"},
        ],
    }


@app.get("/public/carteirinha/{pet_key}", tags=["Público"])
@limiter.limit("60/minute")
async def public_vaccination_card(request: Request, pet_key: str):
    from database import AsyncSessionLocal
    from models import Pet, PetProtection, User as UserModel
    from sqlalchemy import select
    from sqlalchemy.orm import selectinload
    from datetime import datetime

    async with AsyncSessionLocal() as db:
        import public_links
        pet = await public_links.find_pet(db, pet_key, selectinload(Pet.breed), selectinload(Pet.vaccines), selectinload(Pet.owner))
        if not pet:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Pet não encontrado")

        # Vermífugo e antipulgas: só a aplicação mais recente de cada um, com as
        # duas datas. Sem produto nem observação (dado mínimo no link público).
        prot_rows = (await db.execute(
            select(PetProtection)
            .where(PetProtection.pet_id == pet.id)
            .order_by(PetProtection.applied_at.desc())
        )).scalars().all()
        protections: dict[str, dict] = {}
        for pr in prot_rows:
            if pr.kind in ("vermifugo", "antipulgas") and pr.kind not in protections:
                protections[pr.kind] = {
                    "kind": pr.kind,
                    "applied_at": pr.applied_at.date().isoformat(),
                    "next_due": pr.next_due.date().isoformat(),
                }

        vaccines_sorted = sorted(pet.vaccines, key=lambda v: v.date_given, reverse=True)

        return {
            "pet": {
                "id": pet.id,
                "name": pet.name,
                "species": pet.species,
                "breed": pet.breed.name if pet.breed else None,
                "birth_date": pet.birth_date.isoformat() if pet.birth_date else None,
                "weight": pet.weight,
                "color": pet.color,
                "theme_color": pet.theme_color,
                "gender": pet.gender,
                "neutered": pet.neutered,
                "microchip": public_links.mask_microchip(pet.microchip),
                "photo": pet.photo,
                "public_token": pet.public_token,
            },
            "owner": {
                # só o primeiro nome: a carteirinha circula entre hotéis, creches e grupos
                "name": public_links.first_name(pet.owner.name),
            },
            "vaccines": [
                {
                    "id": v.id,
                    "name": v.name,
                    "date_given": v.date_given.isoformat(),
                    "next_due": v.next_due.isoformat() if v.next_due else None,
                    "lot_number": v.lot_number,
                    "veterinarian": v.veterinarian,
                }
                for v in vaccines_sorted
            ],
            "protections": list(protections.values()),
            "generated_at": datetime.utcnow().isoformat(),
        }


@app.get("/health", tags=["Status"])
async def health_check():
    from email_service import email_configured
    return JSONResponse(
        content={
            "status": "healthy",
            "app": settings.APP_NAME,
            "port": settings.PORT,
            "email_configured": email_configured(),
        }
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=settings.PORT,
        reload=True,
        log_level="info",
    )
