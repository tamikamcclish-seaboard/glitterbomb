"""
CLI entry point -- Argument parsing and command dispatch.

Provides the main command-line interface for:
1. Uploading documents (--upload)
2. Pasting text (--paste)
3. Chat mode (--chat)
4. Specifying output path (--output)
5. Selecting LLM provider (--llm-provider)
6. Verbose mode (--verbose)
7. Version display (--version)
"""

import hashlib
import sys
import time
from pathlib import Path

import click

from .analyzer.text_analyzer import TextAnalyzer
from .diagram.diagram_builder import DiagramBuilder
from .export.visio_exporter import VisioExporter
from .parsers.document_parser import DocumentParser
from .utils.config import Config
from .utils.exceptions import (
    BPFGException,
    DiagramGenerationError,
    DocumentParseError,
    LLMError,
    ValidationError,
    VisioExportError,
)
from .utils.logger import get_logger

# Module-level logger (will be configured per session)
logger = None


def _configure_logger(config: Config) -> None:
    """Configure the root logger based on config settings."""
    global logger
    from .utils.logger import configure_root_logger

    configure_root_logger(config)
    logger = get_logger(__name__)


@click.command()
@click.option(
    "--upload",
    type=click.Path(exists=True),
    help="Path to document file (DOCX, XLSX, PDF, TXT)",
)
@click.option(
    "--paste",
    type=str,
    help="Text to analyze (meeting notes, description, etc.)",
)
@click.option(
    "--chat",
    is_flag=True,
    help="Interactive chat mode for process description",
)
@click.option(
    "--output",
    "-o",
    type=click.Path(),
    default=None,
    help="Output path for generated .vsdx file (default: process.vsdx)",
)
@click.option(
    "--provider",
    type=click.Choice(["claude", "azure", "openai", "none"], case_sensitive=False),
    default=None,
    help="LLM provider to use (default: from .env)",
)
@click.option(
    "--verbose",
    "-v",
    is_flag=True,
    help="Enable debug logging",
)
@click.version_option(
    version="1.0.0",
    prog_name="bpfg",
    message="Business Process Flow Generator v%(version)s",
)
def main(
    upload: str = None,
    paste: str = None,
    chat: bool = False,
    output: str = None,
    provider: str = None,
    verbose: bool = False,
) -> None:
    """
    Business Process Flow Generator CLI.

    Transform unstructured business documents into executable process flow
    diagrams ready for Microsoft Visio.

    Three ways to use:

    \b
    1. Upload a document:
       bpfg --upload charter.docx --output my_process.vsdx

    \b
    2. Paste text:
       bpfg --paste "Vendor submits request, HR reviews, background check..."

    \b
    3. Interactive chat:
       bpfg --chat

    For help with options, run: bpfg --help
    """
    try:
        # Load configuration
        logger = None
        logger_obj = None
        logger_obj = get_logger(__name__)

        # Print welcome message
        click.secho(
            "\n=== Business Process Flow Generator v1.0 ===",
            fg="blue",
            bold=True,
        )

        click.echo("Loading configuration from .env...")
        config = Config.from_env()
        config.validate()

        # Override log level if verbose
        if verbose:
            from .utils.config import LogLevel

            config.log_level = LogLevel.DEBUG

        # Now configure logger with possibly updated config
        from .utils.logger import configure_root_logger

        configure_root_logger(config)
        logger_obj = get_logger(__name__)
        logger_obj.info("Configuration loaded successfully")

        # Override LLM provider if specified
        if provider:
            config.llm_provider = provider.lower()
            logger_obj.info(f"LLM provider set to: {config.llm_provider}")

        # Validate exactly one input method selected
        input_methods = sum([bool(upload), bool(paste), bool(chat)])
        if input_methods != 1:
            raise click.UsageError(
                "Specify exactly one of: --upload FILE, --paste TEXT, or --chat"
            )

        start_time = time.time()

        # Dispatch to appropriate handler
        if upload:
            _handle_upload(upload, output, config, logger_obj)
        elif paste:
            _handle_paste(paste, output, config, logger_obj)
        else:  # chat
            _handle_chat(output, config, logger_obj)

        elapsed = time.time() - start_time
        click.secho(f"\n[OK] Success! Processed in {elapsed:.1f} seconds.", fg="green", bold=True)
        logger_obj.info(f"Completed successfully in {elapsed:.1f}s")
        sys.exit(0)

    except click.UsageError as e:
        click.secho(f"\n[ERR] Usage Error: {e.message}", fg="red", bold=True)
        if logger_obj:
            logger_obj.error(f"Usage error: {e}")
        sys.exit(2)
    except DocumentParseError as e:
        click.secho(f"\n[ERR] Document Parse Error: {e.message}", fg="red", bold=True)
        click.echo("  Suggestion: Ensure the file is a valid DOCX, XLSX, PDF, or TXT file.")
        if logger_obj:
            logger_obj.error(f"DocumentParseError: {e}", exc_info=True)
        sys.exit(1)
    except LLMError as e:
        click.secho(f"\n[ERR] LLM Error: {e.message}", fg="red", bold=True)
        click.echo("  Suggestion: Check your API credentials and retry.")
        if logger_obj:
            logger_obj.error(f"LLMError: {e}", exc_info=True)
        sys.exit(1)
    except ValidationError as e:
        click.secho(f"\n[ERR] Validation Error: {e.message}", fg="red", bold=True)
        if logger_obj:
            logger_obj.error(f"ValidationError: {e}", exc_info=True)
        sys.exit(1)
    except DiagramGenerationError as e:
        click.secho(f"\n[ERR] Diagram Generation Error: {e.message}", fg="red", bold=True)
        if logger_obj:
            logger_obj.error(f"DiagramGenerationError: {e}", exc_info=True)
        sys.exit(1)
    except VisioExportError as e:
        click.secho(f"\n[ERR] Visio Export Error: {e.message}", fg="red", bold=True)
        click.echo("  Suggestion: Check write permissions for the output directory.")
        if logger_obj:
            logger_obj.error(f"VisioExportError: {e}", exc_info=True)
        sys.exit(1)
    except BPFGException as e:
        click.secho(f"\n[ERR] Error: {str(e)}", fg="red", bold=True)
        if logger_obj:
            logger_obj.error(f"BPFGException: {e}", exc_info=True)
        sys.exit(1)
    except KeyboardInterrupt:
        click.secho("\n\nCancelled by user.", fg="yellow")
        if logger_obj:
            logger_obj.info("User cancelled operation (Ctrl+C)")
        sys.exit(130)
    except Exception as e:
        click.secho(
            f"\n[ERR] Unexpected error: {str(e)}",
            fg="red",
            bold=True,
        )
        if logger_obj:
            logger_obj.error(f"Unhandled exception: {e}", exc_info=True)
        sys.exit(1)


def _handle_upload(file_path: str, output_file: str, config: Config, logger_obj) -> None:
    """
    Process uploaded document.

    Args:
        file_path: Path to document file
        output_file: Output .vsdx file path (auto-generated if None)
        config: Application configuration
        logger_obj: Logger instance

    Raises:
        DocumentParseError: If document parsing fails
        LLMError: If LLM analysis fails
        DiagramGenerationError: If diagram building fails
        VisioExportError: If export fails
    """
    file_path_obj = Path(file_path)

    # Determine output file
    if output_file is None:
        output_file = file_path_obj.stem + ".vsdx"

    logger_obj.info(f"Upload mode: Processing document {file_path}")

    # Parse document
    click.echo(f"Parsing {file_path_obj.name}...")
    logger_obj.info(f"Parsing document: {file_path}")
    text = DocumentParser(config).parse(file_path_obj)

    # Calculate file hash for audit trail
    file_hash = _calculate_file_hash(file_path_obj, logger_obj)
    logger_obj.info(f"Document parsed: {len(text)} chars, hash={file_hash}")

    # Analyze with LLM
    click.echo("Analyzing with LLM...")
    logger_obj.info("Starting LLM analysis")
    entities = TextAnalyzer(config).analyze(text)

    logger_obj.info(
        f"Entities extracted: {len(entities.get('actors', []))} actors, "
        f"{len(entities.get('steps', []))} steps"
    )

    # Generate diagram
    click.echo("Generating diagram...")
    logger_obj.info("Building diagram from entities")
    diagram_model = DiagramBuilder(entities).build()

    # Export to Visio
    click.echo(f"Exporting to {output_file}...")
    logger_obj.info(f"Exporting diagram to Visio format: {output_file}")
    vdx_bytes = VisioExporter().to_vdx(diagram_model)

    output_path = Path(output_file)
    output_path.write_bytes(vdx_bytes)

    logger_obj.info(f"Diagram exported to {output_path}")
    click.secho(f"[OK] Process diagram saved to {output_file}", fg="green")


def _handle_paste(text: str, output_file: str, config: Config, logger_obj) -> None:
    """
    Process pasted text.

    Args:
        text: Text to analyze
        output_file: Output .vsdx file path (default: process.vsdx)
        config: Application configuration
        logger_obj: Logger instance

    Raises:
        ValidationError: If text exceeds length limit
        LLMError: If LLM analysis fails
        DiagramGenerationError: If diagram building fails
        VisioExportError: If export fails
    """
    # Validate length
    MAX_PASTE_LENGTH = 5000
    if len(text) > MAX_PASTE_LENGTH:
        raise ValidationError(
            "Text",
            f"Input exceeds {MAX_PASTE_LENGTH} character limit ({len(text)} chars)",
        )

    if output_file is None:
        output_file = "process.vsdx"

    logger_obj.info(f"Paste mode: Processing {len(text)} chars of text")

    click.echo(f"Analyzing pasted text ({len(text)} chars)...")
    logger_obj.info(f"Paste input: {len(text)} chars")

    # Analyze with LLM
    click.echo("Analyzing with LLM...")
    logger_obj.info("Starting LLM analysis")
    entities = TextAnalyzer(config).analyze(text)

    logger_obj.info(
        f"Entities extracted: {len(entities.get('actors', []))} actors, "
        f"{len(entities.get('steps', []))} steps"
    )

    # Build + export
    click.echo("Generating diagram...")
    logger_obj.info("Building diagram from entities")
    diagram_model = DiagramBuilder(entities).build()

    click.echo(f"Exporting to {output_file}...")
    logger_obj.info(f"Exporting diagram to Visio format: {output_file}")
    vdx_bytes = VisioExporter().to_vdx(diagram_model)

    output_path = Path(output_file)
    output_path.write_bytes(vdx_bytes)

    logger_obj.info(f"Diagram exported to {output_path}")
    click.secho(f"[OK] Process diagram saved to {output_file}", fg="green")


def _handle_chat(output_file: str, config: Config, logger_obj) -> None:
    """
    Interactive chat mode.

    User describes process in natural language, system generates diagram.
    Supports multiple iterations with refinement.

    Args:
        output_file: Output .vsdx file path (default: process.vsdx)
        config: Application configuration
        logger_obj: Logger instance

    Raises:
        LLMError: If LLM analysis fails
        DiagramGenerationError: If diagram building fails
        VisioExportError: If export fails
    """
    if output_file is None:
        output_file = "process.vsdx"

    logger_obj.info("Chat mode: Starting interactive session")

    click.secho("\n=== Chat Mode ===", fg="cyan", bold=True)
    click.echo("Describe your business process (press ENTER twice when done).")
    click.echo("Type 'quit' or press Ctrl+C to exit.\n")

    iteration = 0
    while True:
        iteration += 1
        logger_obj.info(f"Chat iteration: {iteration}")

        # Gather multi-line input
        lines = []
        empty_count = 0

        try:
            click.echo(f"[Iteration {iteration}]")
            while True:
                line = click.prompt("", default="", show_default=False)

                if line.lower() == "quit":
                    click.secho("\nGoodbye!", fg="cyan")
                    logger_obj.info("User quit chat mode")
                    return

                if not line:
                    empty_count += 1
                    if empty_count >= 2:
                        break
                else:
                    empty_count = 0
                    lines.append(line)

        except KeyboardInterrupt:
            raise

        if not lines:
            click.echo("No input provided. Please try again.\n")
            continue

        text = "\n".join(lines)
        logger_obj.info(f"Chat input (iteration {iteration}): {len(text)} chars")

        # Analyze
        click.echo("\nAnalyzing...")
        logger_obj.info("Starting LLM analysis")
        entities = TextAnalyzer(config).analyze(text)

        logger_obj.info(
            f"Entities extracted: {len(entities.get('actors', []))} actors, "
            f"{len(entities.get('steps', []))} steps"
        )

        # Build + export
        click.echo("Generating diagram...")
        logger_obj.info("Building diagram from entities")
        diagram_model = DiagramBuilder(entities).build()

        click.echo("Exporting to Visio format...")
        logger_obj.info("Exporting diagram to Visio format")
        vdx_bytes = VisioExporter().to_vdx(diagram_model)

        # Determine output filename (support multiple iterations)
        if iteration == 1:
            out_path = Path(output_file)
        else:
            stem = Path(output_file).stem
            suffix = Path(output_file).suffix
            out_path = Path(output_file).parent / f"{stem}_v{iteration}{suffix}"

        out_path.write_bytes(vdx_bytes)

        logger_obj.info(f"Chat iteration {iteration}: Diagram exported to {out_path}")
        click.secho(f"[OK] Diagram saved to {out_path}", fg="green")

        # Prompt to refine
        click.echo("")
        refine = click.confirm("Would you like to refine the process?", default=False)

        if not refine:
            click.secho(
                "\n[OK] Complete! Edit your diagram in Microsoft Visio.",
                fg="green",
                bold=True,
            )
            logger_obj.info("User completed chat mode")
            break

        click.echo("\nDescribe additional details or changes:\n")


def _calculate_file_hash(file_path: Path, logger_obj=None) -> str:
    """
    Calculate MD5 hash of file for audit trail.

    Args:
        file_path: Path to file
        logger_obj: Optional logger instance

    Returns:
        MD5 hash hexdigest

    Raises:
        OSError: If file cannot be read
    """
    md5 = hashlib.md5()
    try:
        with open(file_path, "rb") as f:
            for chunk in iter(lambda: f.read(4096), b""):
                md5.update(chunk)
        return md5.hexdigest()
    except OSError as e:
        if logger_obj:
            logger_obj.warning(f"Could not calculate file hash: {e}")
        return ""


def _calculate_hash(text: str) -> str:
    """
    Calculate MD5 hash of text for audit trail.

    Args:
        text: Text to hash

    Returns:
        MD5 hash hexdigest
    """
    return hashlib.md5(text.encode()).hexdigest()


if __name__ == "__main__":
    main()
