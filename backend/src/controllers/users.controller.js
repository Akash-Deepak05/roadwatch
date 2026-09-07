const usersService = require('../services/users.service');
const { sendSuccess } = require('../utils/ApiResponse');

const getAllUsers = async (req, res, next) => {
  try {
    const { users, pagination } = await usersService.getAllUsers(req.query);
    sendSuccess(res, 200, users, 'Users retrieved', pagination);
  } catch (err) { next(err); }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await usersService.getUserById(req.params.id);
    sendSuccess(res, 200, user);
  } catch (err) { next(err); }
};

const updateUser = async (req, res, next) => {
  try {
    const user = await usersService.updateUser(req.params.id, req.body);
    sendSuccess(res, 200, user, 'User updated');
  } catch (err) { next(err); }
};

const deactivateUser = async (req, res, next) => {
  try {
    const user = await usersService.deactivateUser(req.params.id);
    sendSuccess(res, 200, user, 'User deactivated');
  } catch (err) { next(err); }
};

module.exports = { getAllUsers, getUserById, updateUser, deactivateUser };
