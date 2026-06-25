const matchingService = require('../services/matchingService');

exports.suggestions = async (req, res, next) => {
  try { res.json(await matchingService.suggestions(req.user.id)); } catch (error) { next(error); }
};
