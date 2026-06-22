export interface AutocompleteState {
  show: boolean;
  suggestions: string[];
  activeIndex: number;
  x: number;
  y: number;
  type: 'character' | 'location' | 'extension' | 'tag';
  query: string;
}

export function getAutocompleteSuggestions(
  elementType: string,
  text: string,
  suggestions: { characters: string[]; locations: string[]; extensions: string[] }
): { type: 'character' | 'location' | 'extension' | 'tag' | null; query: string; list: string[] } {
  const upper = text.toUpperCase();

  // 1. Detect hashtag trigger '#' for production tags
  const hashMatch = text.match(/#(\w*)$/);
  if (hashMatch) {
    const query = hashMatch[1].toUpperCase();
    const categories = ['PROP', 'COSTUME', 'VEHICLE', 'SFX'];
    const list = categories.filter(c => c.startsWith(query));
    return { type: 'tag', query, list };
  }

  // 2. Detect character mentions trigger '@' for character tagging
  const charMentionMatch = text.match(/@(\w*)$/);
  if (charMentionMatch) {
    const query = charMentionMatch[1].toUpperCase();
    const list = suggestions.characters.filter(char => char.toUpperCase().startsWith(query));
    return { type: 'character', query, list };
  }

  if (elementType === 'sceneHeading') {
    // 1. Suggesting INT/EXT prefix
    const prefixes = ['INT.', 'EXT.', 'INT/EXT.', 'EXT/INT.'];
    const matchedPrefix = prefixes.find(p => upper.startsWith(p));
    
    if (!matchedPrefix) {
      const list = prefixes.filter(p => p.startsWith(upper));
      return { type: 'location', query: upper, list };
    }
    
    // 2. Suggesting extensions if there is a dash
    if (upper.includes(' - ')) {
      const parts = upper.split(' - ');
      const query = parts[parts.length - 1].trim();
      const list = suggestions.extensions.filter(ext => ext.startsWith(query) && ext !== query);
      return { type: 'extension', query, list };
    }

    // 3. Suggesting location names
    const query = upper.slice(matchedPrefix.length).trim();
    const list = suggestions.locations.filter(loc => loc.toUpperCase().startsWith(query) && loc.toUpperCase() !== query);
    return { type: 'location', query, list };
  }

  if (elementType === 'character') {
    const query = upper.trim();
    const list = suggestions.characters.filter(char => char.toUpperCase().startsWith(query) && char.toUpperCase() !== query);
    return { type: 'character', query, list };
  }

  return { type: null, query: '', list: [] };
}
