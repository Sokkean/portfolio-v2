import { StorageService } from './storage.service.js';
import type { AppConfig } from '../../config/app-config.service.js';

const settings: Record<string, string> = {
  STORAGE_DRIVER: 'github',
  GITHUB_STORAGE_REPO: 'me/media',
  GITHUB_STORAGE_TOKEN: 'tok',
  GITHUB_STORAGE_BRANCH: 'main',
  MEDIA_PUBLIC_URL: 'https://cdn.jsdelivr.net/gh/me/media@main/',
};
const config = { get: (key: string) => settings[key] } as unknown as AppConfig;
const API = 'https://api.github.com/repos/me/media/contents';

const json = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });

describe('StorageService (github driver)', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let storage: StorageService;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    storage = new StorageService(config);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('commits a new file as base64 on the branch', async () => {
    fetchMock.mockResolvedValueOnce(json(404)).mockResolvedValueOnce(json(201));
    await storage.put('2026-12/a.webp', Buffer.from('hi'), 'image/webp');

    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe(`${API}/2026-12/a.webp`);
    expect(init.method).toBe('PUT');
    expect(init.headers.authorization).toBe('Bearer tok');
    expect(JSON.parse(init.body)).toEqual({ message: 'media: add 2026-12/a.webp', content: 'aGk=', branch: 'main' });
  });

  it('retries when another commit landed at the same time (409)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(404))
      .mockResolvedValueOnce(json(409))
      .mockResolvedValueOnce(json(404))
      .mockResolvedValueOnce(json(201));
    await storage.put('k.webp', Buffer.from('x'), 'image/webp');
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('throws with the GitHub status on other errors', async () => {
    fetchMock.mockResolvedValueOnce(json(404)).mockResolvedValueOnce(json(403, { message: 'denied' }));
    await expect(storage.put('k.webp', Buffer.from('x'), 'image/webp')).rejects.toThrow(/403/);
  });

  it('reads the raw file', async () => {
    fetchMock.mockResolvedValueOnce(new Response('pdf-bytes'));
    expect((await storage.get('cv.pdf')).toString()).toBe('pdf-bytes');
    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/cv.pdf?ref=main`);
    expect(fetchMock.mock.calls[0][1].headers.accept).toBe('application/vnd.github.raw+json');
  });

  it('deletes with the current sha, and ignores files that are already gone', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { sha: 'abc' })).mockResolvedValueOnce(json(200));
    await storage.delete('k.webp');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ message: 'media: delete k.webp', sha: 'abc', branch: 'main' });

    fetchMock.mockReset().mockResolvedValueOnce(json(404));
    await storage.delete('gone.webp');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('builds public URLs from MEDIA_PUBLIC_URL', () => {
    expect(storage.url('2026-12/a.webp')).toBe('https://cdn.jsdelivr.net/gh/me/media@main/2026-12/a.webp');
    expect(storage.url(null)).toBeNull();
  });
});
