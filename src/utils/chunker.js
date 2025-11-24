export const chunkText = (text, chunkSize = 1000, chunkOverlap = 200) => {

    const cleaned = text.replace(/\s+/g, " ").trim();

    const chunks = [];
    let start = 0;
    let idx = 0;

    while (start < cleaned.length) {

        let end = start + chunkSize;
        if (end > cleaned.length) end = cleaned.length;

        let chunk = cleaned.slice(start, end).trim();

        // Skip too-small chunks
        if (chunk.length < 50) {
            start = end;
            continue;
        }

        // NEW LOGIC: Split at nearest sentence boundary
        const lastEnd = Math.max(
            chunk.lastIndexOf("."),
            chunk.lastIndexOf("!"),
            chunk.lastIndexOf("?")
        );

        if (lastEnd > chunkSize * 0.3) {
            chunk = chunk.slice(0, lastEnd + 1);
        }

        chunks.push({
            chunk,
            chunkIndex: idx++,
        });

        // Move start with overlap
        start = start + (chunkSize - chunkOverlap);
    }

    return chunks;
};
