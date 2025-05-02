const errorHandler = (err, req, res, next) => {
    console.error(err.stack);
    
    const statusCode = err.statusCode || 500;
    const message = statusCode === 500 ? 'Something went wrong!' : err.message;
    
    res.status(statusCode).render('errors/error', {
        status: statusCode,
        message: message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : null
    });
};

class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
    }
}

module.exports = { errorHandler, AppError };