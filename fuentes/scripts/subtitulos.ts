import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import * as readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TRANSCRIPTIONS_DIR = path.join(__dirname, '..', 'transcripciones');

interface SubtitleBlock {
  start: string;
  end: string;
  text: string;
}

function parseVttFile(vttContent: string): SubtitleBlock[] {
  const lines = vttContent.split('\n');
  const blocks: SubtitleBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    if (line && line.includes('-->')) {
      const [start, end] = line.split('-->').map((s) => s.trim());
      let text = '';
      i++;

      while (i < lines.length && lines[i].trim()) {
        text += (text ? ' ' : '') + lines[i].trim();
        i++;
      }

      blocks.push({ start, end, text: text.replace(/<[^>]+>/g, '') });
    }
    i++;
  }

  return blocks;
}

function timeToSeconds(timeStr: string): number {
  const parts = timeStr.split(':');
  const hours = parseInt(parts[0], 10) || 0;
  const minutes = parseInt(parts[1], 10) || 0;
  const seconds = parseFloat(parts[2]) || 0;
  return hours * 3600 + minutes * 60 + seconds;
}

function formatTimestamp(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `[${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}]`;
}

function cleanTranscription(blocks: SubtitleBlock[], videoTitle: string, videoUrl: string): string {
  if (blocks.length === 0) return '';

  const lines: string[] = [];
  lines.push(`# ${videoTitle}`);
  lines.push(`📺 ${videoUrl}`);
  lines.push('');

  const BLOCK_DURATION = 30;
  let currentTime = 0;
  let blockTexts: string[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const blockTime = timeToSeconds(block.start);

    if (blockTime >= currentTime + BLOCK_DURATION && blockTexts.length > 0) {
      const cleaned = removeDuplicateLines(blockTexts);
      if (cleaned.trim()) {
        const timestamp = formatTimestamp(currentTime);
        lines.push(`${timestamp} ${cleaned}`);
      }
      blockTexts = [];
      currentTime = blockTime;
    }

    const cleanedText = block.text.trim();
    if (cleanedText) {
      blockTexts.push(cleanedText);
    }
  }

  if (blockTexts.length > 0) {
    const cleaned = removeDuplicateLines(blockTexts);
    if (cleaned.trim()) {
      const timestamp = formatTimestamp(currentTime);
      lines.push(`${timestamp} ${cleaned}`);
    }
  }

  return lines.join('\n');
}

function removeDuplicateLines(phrases: string[]): string {
  if (phrases.length === 0) return '';

  const words: string[] = [];

  for (const phrase of phrases) {
    const phraseWords = phrase.trim().split(/\s+/).filter(w => w);

    if (words.length === 0) {
      words.push(...phraseWords);
      continue;
    }

    // Buscar el prefijo más largo de phraseWords que coincida con el sufijo de words
    let matchLength = 0;
    for (let len = 1; len <= Math.min(phraseWords.length, words.length); len++) {
      const prefix = phraseWords.slice(0, len);
      const suffix = words.slice(-len);

      if (prefix.join(' ') === suffix.join(' ')) {
        matchLength = len;
      }
    }

    // Añadir solo las palabras nuevas (que no estaban en el prefijo coincidente)
    const newWords = phraseWords.slice(matchLength);
    words.push(...newWords);
  }

  return words.join(' ');
}

async function downloadSubtitles(videoId: string, videoTitle: string, videoUrl: string): Promise<string | null> {
  console.log(`📥 Descargando subtítulos para: ${videoTitle}`);

  try {
    const tempDir = path.join(__dirname, '..', `temp_subs_${videoId}`);
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    execSync(
      `python -m yt_dlp --skip-download --write-subs --write-auto-subs --sub-langs "es.*" --sub-format vtt --quiet --no-warnings "${videoUrl}" -o "%(id)s"`,
      { cwd: tempDir, shell: 'cmd.exe', stdio: ['pipe', 'pipe', 'ignore'] }
    );

    const files = fs.readdirSync(tempDir);
    const vttFile = files.find((f) => f.endsWith('.es.vtt') || f.endsWith('.es-ES.vtt'));

    if (!vttFile) {
      console.log(`⚠️  No se encontraron subtítulos en ES para ${videoId}`);
      fs.rmSync(tempDir, { recursive: true, force: true });
      return null;
    }

    const vttPath = path.join(tempDir, vttFile);
    const vttContent = fs.readFileSync(vttPath, 'utf-8');
    const blocks = parseVttFile(vttContent);
    const transcription = cleanTranscription(blocks, videoTitle, videoUrl);

    fs.rmSync(tempDir, { recursive: true, force: true });

    if (!transcription) {
      console.log(`⚠️  Transcripción vacía para ${videoId}`);
      return null;
    }

    return transcription;
  } catch (error) {
    console.error(`❌ Error descargando subtítulos para ${videoId}:`, (error as Error).message);
    return null;
  }
}

async function processVideos(videoIds: string[]) {
  const successCount = { count: 0 };
  const failures: string[] = [];

  for (const videoId of videoIds) {
    const metadataFile = path.join(__dirname, '..', 'metadatos', `${videoId}.json`);

    if (!fs.existsSync(metadataFile)) {
      console.log(`⚠️  No se encontró metadata para ${videoId}`);
      failures.push(videoId);
      continue;
    }

    const metadata = JSON.parse(fs.readFileSync(metadataFile, 'utf-8'));
    const transcription = await downloadSubtitles(videoId, metadata.title, metadata.url);

    if (transcription) {
      const outputPath = path.join(TRANSCRIPTIONS_DIR, `${videoId}.txt`);
      fs.writeFileSync(outputPath, transcription, 'utf-8');
      console.log(`✅ Guardado: ${outputPath}`);
      successCount.count++;
    } else {
      failures.push(videoId);
    }
  }

  console.log(`\n📊 Resumen de subtítulos:`);
  console.log(`   ✅ Descargados: ${successCount.count}`);
  console.log(`   ❌ Fallos: ${failures.length}`);
  if (failures.length > 0) {
    console.log(`   Fallos: ${failures.join(', ')}`);
  }
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('Uso: node subtitulos.ts <id1> [id2] [id3]...');
    console.log('Ejemplo: node subtitulos.ts dQw4w9WgXcQ');
    process.exit(1);
  }

  await processVideos(args);
}

main().catch(console.error);
