import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CHANNEL_URL = 'https://www.youtube.com/@BettaTech';
const METADATA_DIR = path.join(__dirname, '..', 'metadatos');
const INDEX_FILE = path.join(__dirname, '..', 'indice.csv');

interface VideoMetadata {
  id: string;
  title: string;
  description: string;
  chapters: Array<{ start: number; title: string }>;
  duration: number;
  upload_date: string;
  url: string;
  type: 'video' | 'short' | 'directo';
}

interface YtDlpOutput {
  id: string;
  title: string;
  description: string;
  chapters?: Array<{ start_time: number; title: string }>;
  duration?: number;
  upload_date?: string;
  webpage_url: string;
}

async function fetchChannelVideos(tab: 'videos' | 'shorts' | 'streams') {
  const tabUrl = `${CHANNEL_URL}/${tab}`;
  console.log(`📥 Descargando ${tab} de ${CHANNEL_URL}...`);

  try {
    const tempDir = path.join(__dirname, '..', `temp_${tab}`);
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
    fs.mkdirSync(tempDir, { recursive: true });

    execSync(
      `python -m yt_dlp --skip-download --write-info-json --quiet --no-warnings -o "%(id)s" "${tabUrl}"`,
      { cwd: tempDir, shell: 'cmd.exe', stdio: ['pipe', 'pipe', 'ignore'], maxBuffer: 10 * 1024 * 1024 }
    );

    const files = fs.readdirSync(tempDir).filter((f) => f.endsWith('.info.json'));
    const videos: YtDlpOutput[] = [];

    for (const file of files) {
      try {
        const content = fs.readFileSync(path.join(tempDir, file), 'utf-8');
        videos.push(JSON.parse(content) as YtDlpOutput);
      } catch (e) {
        // Ignorar archivos que no sean JSON válidos
      }
    }

    fs.rmSync(tempDir, { recursive: true, force: true });
    return videos;
  } catch (error) {
    console.error(`❌ Error descargando ${tab}:`, (error as Error).message);
    return [];
  }
}

function mapToType(tab: 'videos' | 'shorts' | 'streams'): 'video' | 'short' | 'directo' {
  const typeMap = {
    videos: 'video' as const,
    shorts: 'short' as const,
    streams: 'directo' as const,
  };
  return typeMap[tab];
}

function extractChapters(
  chapters?: Array<{ start_time: number; title: string }>
): Array<{ start: number; title: string }> {
  if (!chapters || chapters.length === 0) {
    return [];
  }
  return chapters.map((ch) => ({
    start: ch.start_time,
    title: ch.title || 'Sin título',
  }));
}

function formatDate(uploadDate?: string): string {
  if (!uploadDate) return 'desconocida';
  // uploadDate viene como YYYYMMDD
  if (uploadDate.length === 8) {
    return `${uploadDate.slice(0, 4)}-${uploadDate.slice(4, 6)}-${uploadDate.slice(6, 8)}`;
  }
  return uploadDate;
}

async function saveMetadata(video: YtDlpOutput, type: 'video' | 'short' | 'directo') {
  const metadata: VideoMetadata = {
    id: video.id,
    title: video.title || 'Sin título',
    description: video.description || '',
    chapters: extractChapters(video.chapters),
    duration: video.duration || 0,
    upload_date: formatDate(video.upload_date),
    url: video.webpage_url,
    type,
  };

  const filePath = path.join(METADATA_DIR, `${video.id}.json`);
  fs.writeFileSync(filePath, JSON.stringify(metadata, null, 2), 'utf-8');
  return metadata;
}

async function generateIndex(allVideos: VideoMetadata[]) {
  const sorted = allVideos.sort(
    (a, b) => new Date(b.upload_date).getTime() - new Date(a.upload_date).getTime()
  );

  const csvLines = [
    'id,fecha,duracion_min,tipo,n_capitulos,titulo',
    ...sorted.map(
      (v) =>
        `${v.id},${v.upload_date},${Math.round(v.duration / 60)},${v.type},${v.chapters.length},"${v.title.replace(/"/g, '""')}"`
    ),
  ];

  fs.writeFileSync(INDEX_FILE, csvLines.join('\n'), 'utf-8');
  console.log(`✅ Índice generado: ${csvLines.length - 1} vídeos`);
}

async function main() {
  const allVideos: VideoMetadata[] = [];
  const tabs = ['videos', 'shorts', 'streams'] as const;

  for (const tab of tabs) {
    const videoList = await fetchChannelVideos(tab);
    console.log(`   ${tab}: ${videoList.length} elementos`);

    for (const video of videoList) {
      const metadata = await saveMetadata(video, mapToType(tab));
      allVideos.push(metadata);
    }
  }

  await generateIndex(allVideos);

  const counts = {
    video: allVideos.filter((v) => v.type === 'video').length,
    short: allVideos.filter((v) => v.type === 'short').length,
    directo: allVideos.filter((v) => v.type === 'directo').length,
  };

  console.log(`\n📊 Resumen:`);
  console.log(`   Vídeos: ${counts.video}`);
  console.log(`   Shorts: ${counts.short}`);
  console.log(`   Directos: ${counts.directo}`);
  console.log(`   Total: ${allVideos.length}`);
  console.log(`\n✅ Metadatos guardados en: ${METADATA_DIR}`);
  console.log(`✅ Índice guardado en: ${INDEX_FILE}`);
}

main().catch(console.error);
