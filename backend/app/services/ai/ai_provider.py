from typing import Optional, Dict, Any
from app.core.config import settings
import structlog
import json
import re

logger = structlog.get_logger()

# Placeholder strings that mean "not configured"
_PLACEHOLDERS = {
    "your-gemini-api-key-here",
    "your-openai-api-key-here",
    "your-groq-api-key-here",
    "",
    None,
}


def _is_real_key(key: Optional[str]) -> bool:
    return key not in _PLACEHOLDERS and bool(key and len(key) > 10)


class AIProvider:
    """
    Abstraction layer for AI providers.
    Supports: Gemini (Google) | Groq | OpenAI
    Priority: gemini → groq → openai → fallback
    """

    def __init__(self):
        self._gemini_client = None
        self._gemini_model_name = "gemini-2.0-flash"
        self._groq_client = None
        self._openai_client = None
        self.active_provider: str = "none"
        self._initialize()

    def _initialize(self):
        provider = settings.AI_PROVIDER.lower().strip()

        # ── Try Groq first in auto mode (more reliable) ─────
        if _is_real_key(settings.GROQ_API_KEY) and provider in ("groq", "auto"):
            try:
                from groq import Groq
                self._groq_client = Groq(api_key=settings.GROQ_API_KEY)
                # Quick validation
                self._groq_client.chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    messages=[{"role": "user", "content": "hi"}],
                    max_tokens=5
                )
                self.active_provider = "groq"
                logger.info("✅ Groq AI provider initialized")
                return
            except ImportError:
                logger.warning("groq package not installed")
            except Exception as e:
                logger.warning("Groq init failed", error=str(e))

        # ── Try Gemini ──────────────────────────────────────
        if _is_real_key(settings.GEMINI_API_KEY) and provider in ("gemini", "auto"):
            try:
                from google import genai
                self._gemini_client = genai.Client(api_key=settings.GEMINI_API_KEY)
                # Try models in order until one works
                for model_name in ["gemini-flash-latest", "gemini-2.5-flash-lite", "gemini-pro-latest"]:
                    try:
                        resp = self._gemini_client.models.generate_content(
                            model=model_name, contents="hi",
                            config={"max_output_tokens": 5}
                        )
                        self._gemini_model_name = model_name
                        self.active_provider = "gemini"
                        logger.info(f"✅ Gemini AI provider initialized with {model_name}")
                        return
                    except Exception as me:
                        logger.warning(f"Gemini model {model_name} failed: {me}")
                        continue
                logger.warning("All Gemini models failed")
            except Exception as e:
                logger.warning("Gemini init failed", error=str(e))

        # ── Try OpenAI ───────────────────────────────────────
        if _is_real_key(settings.OPENAI_API_KEY) and provider in ("openai", "auto"):
            try:
                from openai import OpenAI
                self._openai_client = OpenAI(api_key=settings.OPENAI_API_KEY)
                self.active_provider = "openai"
                logger.info("✅ OpenAI provider initialized")
                return
            except Exception as e:
                logger.warning("OpenAI init failed", error=str(e))

        logger.warning(
            "⚠️  No AI provider configured. "
            "Set GEMINI_API_KEY, GROQ_API_KEY, or OPENAI_API_KEY in backend/.env"
        )

    async def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        if self._gemini_client:
            return await self._gemini_generate(prompt, system_prompt)
        elif self._groq_client:
            return await self._groq_generate(prompt, system_prompt)
        elif self._openai_client:
            return await self._openai_generate(prompt, system_prompt)
        else:
            return self._fallback_response()

    # ── Provider implementations ────────────────────────────

    async def _gemini_generate(self, prompt: str, system_prompt: Optional[str]) -> str:
        import time as _time
        full_prompt = f"{system_prompt}\n\n{prompt}" if system_prompt else prompt
        for attempt in range(3):
            try:
                response = self._gemini_client.models.generate_content(
                    model=self._gemini_model_name,
                    contents=full_prompt,
                    config={"temperature": 0.2, "max_output_tokens": 4096},
                )
                return response.text
            except Exception as e:
                err_str = str(e)
                if "503" in err_str or "UNAVAILABLE" in err_str:
                    if attempt < 2:
                        _time.sleep(2 * (attempt + 1))
                        continue
                logger.error("Gemini generation failed", error=err_str)
                return self._fallback_response()
        return self._fallback_response()

    async def _groq_generate(self, prompt: str, system_prompt: Optional[str]) -> str:
        try:
            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})

            response = self._groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",   # fast + free tier
                messages=messages,
                temperature=0.2,
                max_tokens=4096,
            )
            return response.choices[0].message.content or ""
        except Exception as e:
            logger.error("Groq generation failed", error=str(e))
            return self._fallback_response()

    async def _openai_generate(self, prompt: str, system_prompt: Optional[str]) -> str:
        try:
            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})

            response = self._openai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=messages,
                temperature=0.2,
                max_tokens=4096,
            )
            return response.choices[0].message.content or ""
        except Exception as e:
            logger.error("OpenAI generation failed", error=str(e))
            return self._fallback_response()

    def _fallback_response(self) -> str:
        return json.dumps({
            "cause_of_death": "AI provider error — check backend logs",
            "manner_of_death": "undetermined",
            "mechanism_of_death": None,
            "confidence_score": 0.1,
            "summary": "AI generation failed. Check backend logs for details.",
            "medical_findings": [],
            "recommendations": ["Check backend logs", "Verify API key is valid"],
            "injury_patterns": [],
            "organ_observations": [],
            "toxicology_findings": [],
            "extracted_entities": {},
            "reasoning": {
                "cause_of_death_reasoning": "AI unavailable",
                "manner_of_death_reasoning": "AI unavailable",
                "pmi_reasoning": "AI unavailable",
                "confidence_reasoning": "AI unavailable"
            },
            "pmi_estimate": {
                "min_hours": 0, "max_hours": 72, "most_likely_hours": 24,
                "confidence": 0.1, "method": "unavailable",
                "explanation": "AI provider not available"
            }
        })

    def extract_json_from_response(self, text: str) -> Optional[Dict[str, Any]]:
        """Extract JSON from AI response text — handles markdown code blocks."""
        if not text:
            return None

        # Direct parse
        try:
            return json.loads(text.strip())
        except Exception:
            pass

        # Markdown ```json ... ``` block
        for pattern in [r'```json\s*([\s\S]*?)\s*```', r'```\s*([\s\S]*?)\s*```']:
            match = re.search(pattern, text, re.DOTALL)
            if match:
                try:
                    return json.loads(match.group(1).strip())
                except Exception:
                    pass

        # Bare JSON object or array in the text
        for pattern in [r'(\{[\s\S]*\})', r'(\[[\s\S]*\])']:
            match = re.search(pattern, text)
            if match:
                try:
                    return json.loads(match.group(1))
                except Exception:
                    pass

        return None

    @property
    def is_configured(self) -> bool:
        return self.active_provider != "none"


# Singleton — initialized once at startup
ai_provider = AIProvider()
