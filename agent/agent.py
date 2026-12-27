import os
import asyncio
import json
import logging
from dataclasses import dataclass
from typing import Optional

from dotenv import load_dotenv
from livekit import agents, rtc
from livekit.agents import AgentSession, JobContext, WorkerOptions, cli
from livekit.plugins import openai
from livekit.plugins import liveavatar
import httpx

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

APP_BASE_URL = (os.getenv("APP_BASE_URL") or "http://localhost:3000").rstrip("/")
AVATAR_INGEST_SECRET = (os.getenv("AVATAR_INGEST_SECRET") or "").strip()
LIVEAVATAR_AVATAR_ID = (os.getenv("LIVEAVATAR_AVATAR_ID") or "").strip()
LIVEAVATAR_SANDBOX = (os.getenv("LIVEAVATAR_SANDBOX") or "true").strip().lower() == "true"
AVATAR_MAX_MINUTES = int(os.getenv("AVATAR_MAX_MINUTES") or "30")

@dataclass
class InterviewConfig:
    instructions: str
    voice: str
    model: str
    remaining_ms: int

class InterviewAgent(agents.Agent):
    def __init__(self, config: InterviewConfig):
        super().__init__(instructions=config.instructions)
        self.config = config
        self.turns: list[dict] = []
        self.seq = 0
        self._flush_task: Optional[asyncio.Task] = None
        self._warning_sent = False

    async def on_enter(self):
        self._flush_task = asyncio.create_task(self._periodic_flush())
        await self._start_timer()

    async def on_exit(self):
        if self._flush_task:
            self._flush_task.cancel()
            try:
                await self._flush_task
            except asyncio.CancelledError:
                pass
        await self._flush_turns()

    async def _start_timer(self):
        max_ms = min(self.config.remaining_ms, AVATAR_MAX_MINUTES * 60 * 1000)
        warning_ms = max_ms - 60_000
        
        async def timer():
            await asyncio.sleep(warning_ms / 1000)
            if not self._warning_sent:
                await self.session.say("We have about one minute remaining.")
                self._warning_sent = True
            await asyncio.sleep(60)
            await self.session.say("Time is up. Ending the interview now.")
            await self.session.end()
        
        asyncio.create_task(timer())

    async def _periodic_flush(self):
        while True:
            await asyncio.sleep(30)
            await self._flush_turns()

    async def _flush_turns(self):
        if not self.turns:
            return
        turns_to_send = self.turns[:]
        self.turns.clear()
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                await client.post(
                    f"{APP_BASE_URL}/api/realtime/interview/agent-turns",
                    json={"sessionId": self.session_id, "turns": turns_to_send},
                    headers={"Authorization": f"Bearer {AVATAR_INGEST_SECRET}", "Content-Type": "application/json"},
                )
        except Exception as e:
            logger.warning(f"Failed to flush turns: {e}")
            self.turns = turns_to_send + self.turns

    def _add_turn(self, role: str, text: str, interrupted: bool = False):
        self.seq += 1
        self.turns.append({"seq": self.seq, "role": role, "text": text, "interrupted": interrupted})

    async def on_user_speech_committed(self, text: str):
        self._add_turn("user", text)

    async def on_agent_speech_committed(self, text: str, interrupted: bool = False):
        self._add_turn("assistant", text, interrupted)

async def get_interview_config(session_id: str) -> InterviewConfig:
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(
            f"{APP_BASE_URL}/api/realtime/interview/agent-context",
            json={"sessionId": session_id},
            headers={"Authorization": f"Bearer {AVATAR_INGEST_SECRET}", "Content-Type": "application/json"},
        )
        resp.raise_for_status()
        data = resp.json()
        return InterviewConfig(
            instructions=data["instructions"],
            voice=data.get("voice", "marin"),
            model=data.get("model", "gpt-realtime-2.1"),
            remaining_ms=data.get("remainingMs", 30 * 60 * 1000),
        )

async def entrypoint(ctx: JobContext):
    await ctx.connect()
    
    participant = await ctx.wait_for_participant()
    metadata = json.loads(participant.metadata or "{}")
    session_id = metadata.get("sessionId")
    if not session_id:
        logger.error("No sessionId in participant metadata")
        return

    config = await get_interview_config(session_id)
    
    session = AgentSession(
        llm=openai.realtime.RealtimeModel(model=config.model, voice=config.voice),
    )

    avatar = None
    if LIVEAVATAR_AVATAR_ID:
        try:
            avatar = liveavatar.AvatarSession(
                avatar_id=LIVEAVATAR_AVATAR_ID,
                is_sandbox=LIVEAVATAR_SANDBOX,
            )
            await avatar.start(session, room=ctx.room)
            logger.info("LiveAvatar started successfully")
        except Exception as e:
            logger.warning(f"LiveAvatar failed to start, continuing voice-only: {e}")
            await ctx.room.local_participant.set_attributes({"avatar_status": "audio-only"})
            avatar = None
    else:
        await ctx.room.local_participant.set_attributes({"avatar_status": "audio-only"})

    agent = InterviewAgent(config)
    agent.session_id = session_id
    
    await session.start(room=ctx.room, agent=agent)

if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
