import * as service from "../services/applicationService.js";

const send = (res, data, status = 200) => res.status(status).json({ success: true, data });

export const create = async (req, res) =>
  send(res, await service.createApplication(req.auth.userId, req.body), 201);

export const list = async (req, res) =>
  send(res, await service.listApplications(req.auth.userId, req.validated.query));

export const get = async (req, res) =>
  send(res, await service.getApplication(req.auth.userId, req.validated.params.id));

export const update = async (req, res) =>
  send(res, await service.updateApplication(req.auth.userId, req.validated.params.id, req.body));

export const remove = async (req, res) =>
  send(res, await service.deleteApplication(req.auth.userId, req.validated.params.id));

export const addNote = async (req, res) =>
  send(res, await service.addNote(req.auth.userId, req.validated.params.id, req.body), 201);

export const deleteNote = async (req, res) => {
  const { id, noteId } = req.validated.params;
  send(res, await service.deleteNote(req.auth.userId, id, noteId));
};
