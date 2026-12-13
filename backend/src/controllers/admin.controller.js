import { ApiResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';
import * as adminService from '../services/admin.services.js';

const getOverview = asyncHandler(async (req, res) => {
  const data = await adminService.getOverview();
  res.status(200).json(new ApiResponse(200, data, 'Overview fetched'));
});

const listLsps = asyncHandler(async (req, res) => {
  const data = await adminService.listLsps({ status: req.query.status });
  res.status(200).json(new ApiResponse(200, data, 'LSPs fetched'));
});

const approveLsp = asyncHandler(async (req, res) => {
  const data = await adminService.approveLsp(req.params.id);
  res.status(200).json(new ApiResponse(200, data, 'LSP approved'));
});

const rejectLsp = asyncHandler(async (req, res) => {
  const data = await adminService.rejectLsp(req.params.id);
  res.status(200).json(new ApiResponse(200, data, 'LSP rejected'));
});

const listShippers = asyncHandler(async (req, res) => {
  const data = await adminService.listShippers();
  res.status(200).json(new ApiResponse(200, data, 'Shippers fetched'));
});

const listContainers = asyncHandler(async (req, res) => {
  const data = await adminService.listContainers();
  res.status(200).json(new ApiResponse(200, data, 'Containers fetched'));
});

const listBookings = asyncHandler(async (req, res) => {
  const data = await adminService.listBookings();
  res.status(200).json(new ApiResponse(200, data, 'Bookings fetched'));
});

export { getOverview, listBookings, listContainers, listLsps, listShippers, rejectLsp, approveLsp };
