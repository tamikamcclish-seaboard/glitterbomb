"""
LLM Service — wraps Claude (Anthropic) and Azure OpenAI for entity extraction.
Supports provider switching via config.
"""
import logging
import time

from ..utils.config import Config
from ..utils.exceptions import LLMError

logger = logging.getLogger(__name__)


class LLMClient:
    """
    Abstract LLM client supporting Claude and Azure OpenAI providers.
    Handles retries, timeouts, and structured output parsing.
    """

    MAX_RETRIES = 3
    RETRY_DELAY_SECONDS = 2

    def __init__(self, config: Config):
        self.config = config
        # Normalize provider — Config uses LLMProvider enum in production,
        # but tests may inject plain strings via Mock(spec=Config).
        raw_provider = config.llm_provider
        self.provider = raw_provider.value if hasattr(raw_provider, "value") else str(raw_provider)
        self._client = None  # Lazy-initialized

    def _get_client(self):
        """Lazy-initialize the LLM SDK client based on provider."""
        if self._client is not None:
            return self._client

        if self.provider == "claude":
            try:
                import anthropic
                self._client = anthropic.Anthropic(api_key=self.config.anthropic_api_key)
            except ImportError:
                raise LLMError(
                    provider="claude",
                    message="anthropic package not installed. Run: pip install anthropic"
                )
            except Exception as e:
                raise LLMError(provider="claude", message=f"Failed to initialize Claude client: {e}")

        elif self.provider == "azure":
            try:
                from openai import AzureOpenAI
                self._client = AzureOpenAI(
                    api_key=self.config.azure_openai_key,
                    azure_endpoint=self.config.azure_openai_endpoint,
                    api_version="2024-02-01"
                )
            except ImportError:
                raise LLMError(
                    provider="azure",
                    message="openai package not installed. Run: pip install openai"
                )
            except Exception as e:
                raise LLMError(provider="azure", message=f"Failed to initialize Azure OpenAI client: {e}")

        elif self.provider == "openai":
            try:
                from openai import OpenAI
                self._client = OpenAI(api_key=self.config.openai_api_key)
            except ImportError:
                raise LLMError(
                    provider="openai",
                    message="openai package not installed. Run: pip install openai"
                )
            except Exception as e:
                raise LLMError(provider="openai", message=f"Failed to initialize OpenAI client: {e}")

        elif self.provider == "none":
            raise LLMError(
                provider="none",
                message="LLM provider is 'none' — rule-based extraction only. "
                        "Do not call LLMClient directly when provider='none'."
            )

        else:
            raise LLMError(
                provider=self.provider,
                message=f"Unknown LLM provider: {self.provider}. Use 'claude', 'azure', 'openai', or 'none'."
            )

        return self._client

    def complete(self, system_prompt: str, user_prompt: str, max_tokens: int = 2048) -> str:
        """
        Send a completion request to the configured LLM provider.
        Retries up to MAX_RETRIES times on transient failures.

        Returns:
            Raw string response from LLM.

        Raises:
            LLMError on all failure types after retries exhausted.
        """
        last_error = None

        for attempt in range(1, self.MAX_RETRIES + 1):
            try:
                logger.debug(f"LLM call attempt {attempt}/{self.MAX_RETRIES}, provider={self.provider}")
                start = time.time()

                response_text = self._call_provider(system_prompt, user_prompt, max_tokens)

                elapsed = time.time() - start
                logger.info(f"LLM call succeeded in {elapsed:.2f}s (attempt {attempt})")
                return response_text

            except LLMError:
                raise  # Don't retry on configuration errors
            except Exception as e:
                last_error = e
                logger.warning(f"LLM call attempt {attempt} failed: {e}")
                if attempt < self.MAX_RETRIES:
                    time.sleep(self.RETRY_DELAY_SECONDS * attempt)  # Exponential backoff

        raise LLMError(
            provider=self.provider,
            message=f"LLM call failed after {self.MAX_RETRIES} attempts: {last_error}"
        )

    def _call_provider(self, system_prompt: str, user_prompt: str, max_tokens: int) -> str:
        """Dispatch to the correct provider SDK."""
        client = self._get_client()

        if self.provider == "claude":
            return self._call_claude(client, system_prompt, user_prompt, max_tokens)
        elif self.provider == "azure":
            return self._call_azure(client, system_prompt, user_prompt, max_tokens)
        elif self.provider == "openai":
            return self._call_openai(client, system_prompt, user_prompt, max_tokens)

    def _call_claude(self, client, system_prompt: str, user_prompt: str, max_tokens: int) -> str:
        """Call Anthropic Claude API."""
        message = client.messages.create(
            model="claude-3-5-sonnet-20241022",
            max_tokens=max_tokens,
            system=system_prompt,
            messages=[{"role": "user", "content": user_prompt}]
        )
        return message.content[0].text

    def _call_azure(self, client, system_prompt: str, user_prompt: str, max_tokens: int) -> str:
        """Call Azure OpenAI API."""
        response = client.chat.completions.create(
            model=self.config.azure_openai_deployment if hasattr(self.config, 'azure_openai_deployment') and self.config.azure_openai_deployment else "gpt-4o",
            max_tokens=max_tokens,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ]
        )
        return response.choices[0].message.content

    def _call_openai(self, client, system_prompt: str, user_prompt: str, max_tokens: int) -> str:
        """Call OpenAI API."""
        response = client.chat.completions.create(
            model="gpt-4o",
            max_tokens=max_tokens,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ]
        )
        return response.choices[0].message.content
