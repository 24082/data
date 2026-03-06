exports.authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role_id)) {
            return res.status(403).json({
                success: false,
                error: `User role is not authorized to access this route`,
            });
        }
        next();
    };
};