import {
  createContainer,
  deleteContainer,
  updateContainer,
  getMyContainers,
  getContainerById,
  listBookableContainers,
} from '../services/container.services.js';
import { ApiError } from '../utils/api-error.js';
import { ApiResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';
import { matchedData } from 'express-validator';

const addContainer = asyncHandler(async (req, res) => {
  const { id } = req.user;
  const data = req.body;
  if (!id) {
    throw new ApiError(404, "Can't find user");
  }

  const container = await createContainer(id, data);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        container,
      },
      'Container added successfully',
    ),
  );
});

const updateContainerHandler = asyncHandler(async (req, res) => {
  const containerId = req.params.id;
  const data = req.body;
  const user = req.user;
  console.log('containerid:', containerId);

  if (!containerId) {
    throw new ApiError(404, 'Invalid container ID');
  }
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const container = await updateContainer(user, containerId, data);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        container,
      },
      'Container updated successfully',
    ),
  );
});

const deleteContainerHandler = asyncHandler(async (req, res) => {
  const containerId = req.params.id;
  const user = req.user;

  if (!containerId) {
    throw new ApiError(404, 'Invalid container ID');
  }

  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  await deleteContainer(user, containerId);

  return res.status(200).json(new ApiResponse(200, 'Container deleted successfully'));
});

const getMyContainersHandlers = asyncHandler(async (req, res) => {
  const { id } = req.user;
  const { page, limit, tab } = matchedData(req, { locations: ['query'] });

  if (!id) {
    throw new ApiError(404, "Can't find user");
  }

  const containers = await getMyContainers(id, { page, limit, tab });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        containers,
      },
      'Containers fetched successfully',
    ),
  );
});

const getContainerByIdHandler = asyncHandler(async (req, res) => {
  const containerId = req.params.id;
  const user = req.user;
  if (!containerId) {
    throw new ApiError(404, 'Invalid container ID');
  }
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const containers = await getContainerById(user, containerId);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        containers,
      },
      'Container fetched successfully',
    ),
  );
});

const listBookableContainersHandler = asyncHandler(async (req, res) => {
  const { page, limit, origin, destination, readyBy, category, length, width, height, weight } =
    matchedData(req, { locations: ['query'] });

  const result = await listBookableContainers({
    page,
    limit,
    origin,
    destination,
    readyBy,
    category,
    length,
    width,
    height,
    weight,
  });

  return res.status(200).json(
    new ApiResponse(200, {
      result: result,
    }),
  );
});

// controllers/container.controller.js

// export async function searchContainersHandler(req, res, next) {
//   try {
//     const result = await searchContainers(req.validatedQuery);
//     return res.status(200).json(result);
//   } catch (err) {
//     if (err.status) return res.status(err.status).json({ message: err.message });
//     next(err);
//   }
// }

export {
  addContainer,
  updateContainerHandler,
  deleteContainerHandler,
  getMyContainersHandlers,
  getContainerByIdHandler,
  listBookableContainersHandler,
};

// const listMyContainersHandlers = asyncHandler(async (req, res)=>{

// })
