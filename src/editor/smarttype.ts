import type { Editor } from '@tiptap/core';

export interface SmartTypeSuggestions {
  characters: string[];
  locations: string[];
  extensions: string[];
}

const DEFAULT_EXTENSIONS = ['DAY', 'NIGHT', 'LATER', 'SAME', 'CONTINUOUS', 'DAWN', 'DUSK'];
const DEFAULT_LOCATIONS = ['INT.', 'EXT.', 'INT/EXT.', 'EXT/INT.'];

export function extractSmartTypeData(editor: Editor): SmartTypeSuggestions {
  const json = editor.getJSON();
  const characters = new Map<string, number>();
  const locations = new Set<string>();
  
  if (json.content) {
    for (const node of json.content) {
      if (node.type === 'character' && node.content) {
        const name = node.content.map((c: any) => c.text).join('').trim().toUpperCase();
        if (name.length > 0) {
          characters.set(name, (characters.get(name) || 0) + 1);
        }
      } else if (node.type === 'sceneHeading' && node.content) {
        const text = node.content.map((c: any) => c.text).join('').trim().toUpperCase();
        
        // Extract location: INT. LOCATION NAME - DAY -> LOCATION NAME
        let tempText = text;
        for (const prefix of DEFAULT_LOCATIONS) {
          if (tempText.startsWith(prefix)) {
            tempText = tempText.slice(prefix.length).trim();
            break;
          }
        }
        
        // Remove time of day: LOCATION NAME - DAY -> LOCATION NAME
        if (tempText.includes(' - ')) {
          const parts = tempText.split(' - ');
          tempText = parts[0].trim();
        }
        
        if (tempText.length > 0) {
          locations.add(tempText);
        }
      }
    }
  }
  
  // Sort characters by frequency (most used first)
  const sortedCharacters = Array.from(characters.entries())
    .sort((a, b) => b[1] - a[1])
    .map(entry => entry[0]);
    
  return {
    characters: sortedCharacters,
    locations: Array.from(locations),
    extensions: DEFAULT_EXTENSIONS,
  };
}
