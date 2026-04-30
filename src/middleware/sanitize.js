const sanitizeObj = (obj) => {
  if (obj && typeof obj === 'object') {
    for (const key in obj) {
      if (key.startsWith('$') || key.includes('.')) {
        delete obj[key];
      } else if (typeof obj[key] === 'object') {
        sanitizeObj(obj[key]);
      }
    }
  }
  return obj;
};

export const sanitize = (req, res, next) => {
  if (req.body) sanitizeObj(req.body);
  next();
};
