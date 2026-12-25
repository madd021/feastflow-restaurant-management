const { AppError } = require('../utils/errors');

/**
 * Validate req.body, req.query, or req.params using a Zod schema.
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const formatted = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(
        new AppError(
          formatted[0]?.message || 'Validation failed.',
          400,
          'VALIDATION_ERROR',
          formatted
        )
      );
    }
    req[source] = result.data;
    return next();
  };
}

module.exports = { validate };
