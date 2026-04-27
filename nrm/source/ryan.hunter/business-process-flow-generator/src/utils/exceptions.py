"""
Exception module — Custom exception hierarchy for error handling.

Defines domain-specific exceptions for:
1. Document parsing failures
2. LLM analysis errors
3. Diagram generation issues
4. Visio export problems
5. Database operations
"""


class BPFGException(Exception):
    """
    Base exception for all Business Process Flow Generator errors.

    All custom exceptions inherit from this to allow catch-all error handling.
    """

    pass


class DocumentParseError(BPFGException):
    """
    Raised when document parsing fails.

    Occurs when:
    - File format detection fails
    - Character encoding issues
    - Corrupted file structure
    - Unsupported file type
    """

    def __init__(
        self,
        message: str,
        file_path: str = None,
        file_type: str = None,
    ):
        """
        Initialize DocumentParseError.

        Args:
            message: Error description
            file_path: Path to the problematic file
            file_type: Detected or expected file type
        """
        self.message = message
        self.file_path = file_path
        self.file_type = file_type

        full_message = f"Document parse error: {message}"
        if file_path:
            full_message += f" (file: {file_path})"
        if file_type:
            full_message += f" [type: {file_type}]"

        super().__init__(full_message)


class LLMError(BPFGException):
    """
    Raised when LLM provider calls fail.

    Occurs when:
    - API key is missing or invalid
    - API rate limits exceeded
    - Network connection issues
    - LLM returns invalid response format
    - Token limit exceeded
    """

    def __init__(
        self,
        message: str,
        provider: str = None,
        status_code: int = None,
    ):
        """
        Initialize LLMError.

        Args:
            message: Error description
            provider: Which LLM provider failed (claude, azure)
            status_code: HTTP status code from provider (if applicable)
        """
        self.message = message
        self.provider = provider
        self.status_code = status_code

        full_message = f"LLM error: {message}"
        if provider:
            full_message += f" (provider: {provider})"
        if status_code:
            full_message += f" [HTTP {status_code}]"

        super().__init__(full_message)


class DiagramGenerationError(BPFGException):
    """
    Raised when diagram model creation or validation fails.

    Occurs when:
    - Extracted entities are incomplete or invalid
    - Diagram validation fails (orphaned nodes, invalid connections)
    - Layout calculation fails
    - Unsupported diagram structure
    """

    def __init__(
        self,
        message: str,
        issue_type: str = None,
    ):
        """
        Initialize DiagramGenerationError.

        Args:
            message: Error description
            issue_type: Category of issue (validation, layout, structure)
        """
        self.message = message
        self.issue_type = issue_type

        full_message = f"Diagram generation error: {message}"
        if issue_type:
            full_message += f" ({issue_type})"

        super().__init__(full_message)


class VisioExportError(BPFGException):
    """
    Raised when Visio .vdx file generation or export fails.

    Occurs when:
    - XML structure is invalid
    - File write fails (disk full, permission denied)
    - .vdx schema validation fails
    - Visio couldn't open generated file
    """

    def __init__(
        self,
        message: str,
        output_path: str = None,
        xml_error: str = None,
    ):
        """
        Initialize VisioExportError.

        Args:
            message: Error description
            output_path: Path where export was attempted
            xml_error: XML parsing/generation error details
        """
        self.message = message
        self.output_path = output_path
        self.xml_error = xml_error

        full_message = f"Visio export error: {message}"
        if output_path:
            full_message += f" (output: {output_path})"
        if xml_error:
            full_message += f" [XML: {xml_error}]"

        super().__init__(full_message)


class DatabaseError(BPFGException):
    """
    Raised when database operations fail.

    Occurs when:
    - Database file is locked or corrupted
    - Query execution fails
    - Transaction commit fails
    - Schema version mismatch
    - Permission denied on database file
    """

    def __init__(
        self,
        message: str,
        operation: str = None,
        db_path: str = None,
    ):
        """
        Initialize DatabaseError.

        Args:
            message: Error description
            operation: Database operation that failed (INSERT, SELECT, UPDATE, DELETE)
            db_path: Path to the database file
        """
        self.message = message
        self.operation = operation
        self.db_path = db_path

        full_message = f"Database error: {message}"
        if operation:
            full_message += f" (operation: {operation})"
        if db_path:
            full_message += f" [db: {db_path}]"

        super().__init__(full_message)


class ValidationError(BPFGException):
    """
    Raised when input validation fails.

    Occurs when:
    - User input is invalid or incomplete
    - File doesn't exist or isn't readable
    - Configuration is missing or invalid
    - Output path is not writable
    """

    def __init__(
        self,
        message: str,
        field: str = None,
    ):
        """
        Initialize ValidationError.

        Args:
            message: Error description
            field: Which field or input failed validation
        """
        self.message = message
        self.field = field

        full_message = f"Validation error: {message}"
        if field:
            full_message += f" (field: {field})"

        super().__init__(full_message)
