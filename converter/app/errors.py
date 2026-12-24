class ConvertError(Exception):
    """A failure the visitor can understand. `code` is stable; `message` is shown as is."""

    def __init__(self, code: str, message: str, status: int = 422):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
