import { ApiResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';
import {
  sendMessageService,
  getMessagesService,
  markChatReadService,
  listThreadsService,
  hasUnreadService,
} from '../services/chat.services.js';
import { emitChatMessage, emitChatRead } from '../../socket/emmiter.js';

const sendMessageHandler = asyncHandler(async (req, res) => {
  const { message } = await sendMessageService({
    bookingId: req.params.bookingId,
    userId: req.user.id,
    message: req.body.message,
    clientId: req.body.clientId,
  });
  const recipientId = req.body.clientId;
  emitChatMessage({ message, senderId: req.user.id, recipientId });
  return res.status(201).json(new ApiResponse(201, message, 'Message sent'));
});

const getMessagesHandler = asyncHandler(async (req, res) => {
  const data = await getMessagesService({
    bookingId: req.params.bookingId,
    userId: req.user.id,
    before: req.query.before,
  });
  return res.status(200).json(new ApiResponse(200, data, 'Messages fetched'));
});

const markChatReadHandler = asyncHandler(async (req, res) => {
  const data = await markChatReadService({
    bookingId: req.params.bookingId,
    userId: req.user.id,
  });
  emitChatRead(req.user.id, req.params.bookingId);
  return res.status(200).json(new ApiResponse(200, data, 'Marked as read'));
});

const listThreadsHandler = asyncHandler(async (req, res) => {
  const threads = await listThreadsService(req.user.id);
  return res.status(200).json(new ApiResponse(200, threads, 'Chats fetched'));
});

const hasUnreadHandler = asyncHandler(async (req, res) => {
  const unread = await hasUnreadService(req.user.id);
  return res.status(200).json(new ApiResponse(200, { unread }, 'OK'));
});

export {
  sendMessageHandler,
  getMessagesHandler,
  markChatReadHandler,
  listThreadsHandler,
  hasUnreadHandler,
};
