import * as service from './library.service.js';

export async function forMember(req, res) {
  res.json(await service.forMember(req.member));
}

/* Always a download, so an uploaded file never opens as a page of Vmitr */
export async function download(req, res) {
  const { file_name: name, file_type: type, file_data: data } = await service.file(req.member, req.params.id);
  res.set({
    'Content-Type': type, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'",
  });
  res.end(data);
}

/* The rest serves both /admin/library and /chapters/:slug/library */
export async function list(req, res) {
  res.json({ rows: await service.list(req.chapter) });
}

export async function add(req, res) {
  await service.add(req.member, req.chapter, req.data);
  res.status(201).json({ message: 'Added.' });
}

export async function remove(req, res) {
  await service.remove(req.member, req.chapter, req.params.id);
  res.status(204).end();
}
