const validators = {
    isEmail: (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    isUUID: (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val),
    isPhone: (val) => /^\+?[1-9]\d{1,14}$/.test(val),
    isNotEmpty: (val) => val && val.trim().length > 0
}

module.exports = validators
