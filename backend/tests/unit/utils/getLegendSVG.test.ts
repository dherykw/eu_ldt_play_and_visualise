// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { getLegendSVG } from '../../../src/utils/getLegendSVG';

describe('getLegendSVG', () => {
  it('should generate complete SVG legend with fix color', () => {
    const columns = [
      [
        {
          label: 'Rivers',
          color: '{"type":"FIX","default":"#4a90e2ff"}',
        },
      ],
    ];
    const dimensions = {
      width: 210,
      height: 95,
    };
    const config = {
      itemHeight: 25,
      padding: 10,
      boxSize: 15,
      textLeftMargin: 10,
      columnGap: 15,
      charWidthMultiplier: 7.5,
    };

    const svg = getLegendSVG(columns, dimensions, config);
    const lines = svg.split('\n').map((line) => line.trim());

    const expected = [
      '<svg width="210" height="95" xmlns="http://www.w3.org/2000/svg">',
      '<rect x="0" y="0" width="210" height="95" fill="rgba(255, 255, 255, 0.85)" stroke="black" stroke-width="1" />',
      '',
      '<rect x="10" y="10" width="15" height="15" fill="#4a90e2ff" />',
      '<text x="35" y="22" font-family="Liberation Sans" font-size="12" fill="black">Rivers</text>',
      '',
      '</svg>',
    ];

    expect(lines).toEqual(expected);
  });

  it('should generate complete SVG legend with color by value', () => {
    const columns = [
      [
        {
          label: 'Rivers by rank',
          color:
            '{"type":"NUM","default":"#d0021bff","propField":"labelrank","maxColor":"#4a90e2ff","minValue":"2","maxValue":"4"}',
        },
      ],
    ];
    const dimensions = {
      width: 210,
      height: 95,
    };
    const config = {
      itemHeight: 25,
      padding: 10,
      boxSize: 15,
      textLeftMargin: 10,
      columnGap: 15,
      charWidthMultiplier: 7.5,
    };

    const svg = getLegendSVG(columns, dimensions, config);
    const lines = svg.split('\n').map((line) => line.trim());

    const expected = [
      '<svg width="210" height="95" xmlns="http://www.w3.org/2000/svg">',
      '<defs>',
      '<linearGradient id="rivers_by_rank" x1="0%" y1="0%" x2="100%" y2="100%">',
      '<stop offset="0%" stop-color="#d0021bff"/>',
      '<stop offset="100%" stop-color="#4a90e2ff"/>',
      '</linearGradient>',
      '</defs>',
      '<rect x="0" y="0" width="210" height="95" fill="rgba(255, 255, 255, 0.85)" stroke="black" stroke-width="1" />',
      '',
      '<rect x="10" y="10" width="15" height="15" fill="url(#rivers_by_rank)" />',
      '<text x="35" y="22" font-family="Liberation Sans" font-size="12" fill="black">Rivers by rank</text>',
      '',
      '</svg>',
    ];

    expect(lines).toEqual(expected);
  });

  it('should generate complete SVG legend with color by category with general default only', () => {
    const columns = [
      [
        {
          label: 'Rivers by rank',
          color: '{"type":"CAT","default":"gray","propField":"iso_a2"}',
        },
      ],
    ];
    const dimensions = {
      width: 210,
      height: 95,
    };
    const config = {
      itemHeight: 25,
      padding: 10,
      boxSize: 15,
      textLeftMargin: 10,
      columnGap: 15,
      charWidthMultiplier: 7.5,
    };

    const svg = getLegendSVG(columns, dimensions, config);
    const lines = svg.split('\n').map((line) => line.trim());

    const expected = [
      '<svg width="210" height="95" xmlns="http://www.w3.org/2000/svg">',
      '<rect x="0" y="0" width="210" height="95" fill="rgba(255, 255, 255, 0.85)" stroke="black" stroke-width="1" />',
      '',
      '<rect x="10" y="10" width="15" height="15" fill="gray" />',
      '<text x="35" y="22" font-family="Liberation Sans" font-size="12" fill="black">Rivers by rank</text>',
      '',
      '</svg>',
    ];

    expect(lines).toEqual(expected);
  });

  it('should generate complete SVG legend with color by category with default only', () => {
    const columns = [
      [
        {
          label: 'Rivers by rank',
          color:
            '{"type":"CAT","default":"gray","propField":"iso_a2", "catColors":{"default":"gray"}}',
        },
      ],
    ];
    const dimensions = {
      width: 210,
      height: 95,
    };
    const config = {
      itemHeight: 25,
      padding: 10,
      boxSize: 15,
      textLeftMargin: 10,
      columnGap: 15,
      charWidthMultiplier: 7.5,
    };

    const svg = getLegendSVG(columns, dimensions, config);
    const lines = svg.split('\n').map((line) => line.trim());

    const expected = [
      '<svg width="210" height="95" xmlns="http://www.w3.org/2000/svg">',
      '<rect x="0" y="0" width="210" height="95" fill="rgba(255, 255, 255, 0.85)" stroke="black" stroke-width="1" />',
      '',
      '<rect x="10" y="10" width="15" height="15" fill="gray" />',
      '<text x="35" y="22" font-family="Liberation Sans" font-size="12" fill="black">Rivers by rank</text>',
      '',
      '</svg>',
    ];

    expect(lines).toEqual(expected);
  });

  it('should generate complete SVG legend with color by category with default and one color', () => {
    const columns = [
      [
        {
          label: 'Rivers by rank',
          color:
            '{"type":"CAT","default":"gray","propField":"iso_a2","catColors":{"default":"gray","ES":"blue"}}',
        },
      ],
    ];
    const dimensions = {
      width: 210,
      height: 95,
    };
    const config = {
      itemHeight: 25,
      padding: 10,
      boxSize: 15,
      textLeftMargin: 10,
      columnGap: 15,
      charWidthMultiplier: 7.5,
    };

    const svg = getLegendSVG(columns, dimensions, config);
    const lines = svg.split('\n').map((line) => line.trim());

    const expected = [
      '<svg width="210" height="95" xmlns="http://www.w3.org/2000/svg">',
      '<defs>',
      '<linearGradient id="rivers_by_rank" x1="0%" y1="0%" x2="100%" y2="100%">',
      '<stop offset="0%" stop-color="gray"/>',
      '<stop offset="100%" stop-color="blue"/>',
      '</linearGradient>',
      '</defs>',
      '<rect x="0" y="0" width="210" height="95" fill="rgba(255, 255, 255, 0.85)" stroke="black" stroke-width="1" />',
      '',
      '<rect x="10" y="10" width="15" height="15" fill="url(#rivers_by_rank)" />',
      '<text x="35" y="22" font-family="Liberation Sans" font-size="12" fill="black">Rivers by rank</text>',
      '',
      '</svg>',
    ];

    expect(lines).toEqual(expected);
  });

  it('should generate complete SVG legend with color by category with default and two colours', () => {
    const columns = [
      [
        {
          label: 'Rivers by rank',
          color:
            '{"type":"CAT","default":"gray","propField":"iso_a2","catColors":{"default":"gray","ES":"blue", "FR":"red"}}',
        },
      ],
    ];
    const dimensions = {
      width: 210,
      height: 95,
    };
    const config = {
      itemHeight: 25,
      padding: 10,
      boxSize: 15,
      textLeftMargin: 10,
      columnGap: 15,
      charWidthMultiplier: 7.5,
    };

    const svg = getLegendSVG(columns, dimensions, config);
    const lines = svg.split('\n').map((line) => line.trim());

    const expected = [
      '<svg width="210" height="95" xmlns="http://www.w3.org/2000/svg">',
      '<defs>',
      '<linearGradient id="rivers_by_rank" x1="0%" y1="0%" x2="100%" y2="100%">',
      '<stop offset="0%" stop-color="blue"/>',
      '<stop offset="50%" stop-color="gray"/>',
      '<stop offset="100%" stop-color="red"/>',
      '</linearGradient>',
      '</defs>',
      '<rect x="0" y="0" width="210" height="95" fill="rgba(255, 255, 255, 0.85)" stroke="black" stroke-width="1" />',
      '',
      '<rect x="10" y="10" width="15" height="15" fill="url(#rivers_by_rank)" />',
      '<text x="35" y="22" font-family="Liberation Sans" font-size="12" fill="black">Rivers by rank</text>',
      '',
      '</svg>',
    ];

    expect(lines).toEqual(expected);
  });

  it('should generate complete SVG legend with color by category with default and more than two colours', () => {
    const columns = [
      [
        {
          label: 'Rivers by rank',
          color:
            '{"type":"CAT","default":"gray","propField":"iso_a2","catColors":{"default":"gray","ES":"blue", "FR":"red", "DE":"green", "IT":"yellow", "PT":"purple"}}',
        },
      ],
    ];
    const dimensions = {
      width: 210,
      height: 95,
    };
    const config = {
      itemHeight: 25,
      padding: 10,
      boxSize: 15,
      textLeftMargin: 10,
      columnGap: 15,
      charWidthMultiplier: 7.5,
    };

    const svg = getLegendSVG(columns, dimensions, config);
    const lines = svg.split('\n').map((line) => line.trim());

    const expected = [
      '<svg width="210" height="95" xmlns="http://www.w3.org/2000/svg">',
      '<defs>',
      '<linearGradient id="rivers_by_rank" x1="0%" y1="0%" x2="100%" y2="100%">',
      '<stop offset="0%" stop-color="blue"/>',
      '<stop offset="50%" stop-color="gray"/>',
      '<stop offset="100%" stop-color="red"/>',
      '</linearGradient>',
      '</defs>',
      '<rect x="0" y="0" width="210" height="95" fill="rgba(255, 255, 255, 0.85)" stroke="black" stroke-width="1" />',
      '',
      '<rect x="10" y="10" width="15" height="15" fill="url(#rivers_by_rank)" />',
      '<text x="35" y="22" font-family="Liberation Sans" font-size="12" fill="black">Rivers by rank</text>',
      '',
      '</svg>',
    ];

    expect(lines).toEqual(expected);
  });

  it('should generate complete SVG legend with color by category with more than two colours', () => {
    const columns = [
      [
        {
          label: 'Rivers by rank',
          color:
            '{"type":"CAT","default":"gray","propField":"iso_a2","catColors":{"FR":"red", "DE":"green", "IT":"yellow", "PT":"purple"}}',
        },
      ],
    ];
    const dimensions = {
      width: 210,
      height: 95,
    };
    const config = {
      itemHeight: 25,
      padding: 10,
      boxSize: 15,
      textLeftMargin: 10,
      columnGap: 15,
      charWidthMultiplier: 7.5,
    };

    const svg = getLegendSVG(columns, dimensions, config);
    const lines = svg.split('\n').map((line) => line.trim());

    const expected = [
      '<svg width="210" height="95" xmlns="http://www.w3.org/2000/svg">',
      '<defs>',
      '<linearGradient id="rivers_by_rank" x1="0%" y1="0%" x2="100%" y2="100%">',
      '<stop offset="0%" stop-color="red"/>',
      '<stop offset="50%" stop-color="gray"/>',
      '<stop offset="100%" stop-color="green"/>',
      '</linearGradient>',
      '</defs>',
      '<rect x="0" y="0" width="210" height="95" fill="rgba(255, 255, 255, 0.85)" stroke="black" stroke-width="1" />',
      '',
      '<rect x="10" y="10" width="15" height="15" fill="url(#rivers_by_rank)" />',
      '<text x="35" y="22" font-family="Liberation Sans" font-size="12" fill="black">Rivers by rank</text>',
      '',
      '</svg>',
    ];

    expect(lines).toEqual(expected);
  });

  it('should return default color when JSON color is not valid', () => {
    const columns = [
      [
        {
          label: 'Rivers',
          color: '{"type":"FIX","default":"#4a90e2ff"',
        },
      ],
    ];
    const dimensions = {
      width: 210,
      height: 95,
    };
    const config = {
      itemHeight: 25,
      padding: 10,
      boxSize: 15,
      textLeftMargin: 10,
      columnGap: 15,
      charWidthMultiplier: 7.5,
    };

    const svg = getLegendSVG(columns, dimensions, config);
    const lines = svg.split('\n').map((line) => line.trim());

    const expected = [
      '<svg width="210" height="95" xmlns="http://www.w3.org/2000/svg">',
      '<rect x="0" y="0" width="210" height="95" fill="rgba(255, 255, 255, 0.85)" stroke="black" stroke-width="1" />',
      '',
      '<rect x="10" y="10" width="15" height="15" fill="#000000" />',
      '<text x="35" y="22" font-family="Liberation Sans" font-size="12" fill="black">Rivers</text>',
      '',
      '</svg>',
    ];

    expect(lines).toEqual(expected);
  });

  it('should generate complete SVG legend combining fixed, numeric and category colors', () => {
    const columns = [
      [
        {
          label: 'Fixed Color Layer',
          color: '{"type":"FIX","default":"#4a90e2ff"}',
        },
        {
          label: 'Numeric Layer',
          color:
            '{"type":"NUM","default":"#d0021bff","propField":"value","maxColor":"#4a90e2ff","minValue":"0","maxValue":"100"}',
        },
        {
          label: 'Category Layer',
          color:
            '{"type":"CAT","default":"gray","propField":"type","catColors":{"default":"gray","A":"blue","B":"red"}}',
        },
      ],
    ];
    const dimensions = {
      width: 210,
      height: 145,
    };
    const config = {
      itemHeight: 25,
      padding: 10,
      boxSize: 15,
      textLeftMargin: 10,
      columnGap: 15,
      charWidthMultiplier: 7.5,
    };

    const svg = getLegendSVG(columns, dimensions, config);
    const lines = svg.split('\n').map((line) => line.trim());

    const expected = [
      '<svg width="210" height="145" xmlns="http://www.w3.org/2000/svg">',
      '<defs>',
      '<linearGradient id="numeric_layer" x1="0%" y1="0%" x2="100%" y2="100%">',
      '<stop offset="0%" stop-color="#d0021bff"/>',
      '<stop offset="100%" stop-color="#4a90e2ff"/>',
      '</linearGradient>',
      '<linearGradient id="category_layer" x1="0%" y1="0%" x2="100%" y2="100%">',
      '<stop offset="0%" stop-color="blue"/>',
      '<stop offset="50%" stop-color="gray"/>',
      '<stop offset="100%" stop-color="red"/>',
      '</linearGradient>',
      '</defs>',
      '<rect x="0" y="0" width="210" height="145" fill="rgba(255, 255, 255, 0.85)" stroke="black" stroke-width="1" />',
      '',
      '<rect x="10" y="10" width="15" height="15" fill="#4a90e2ff" />',
      '<text x="35" y="22" font-family="Liberation Sans" font-size="12" fill="black">Fixed Color Layer</text>',
      '',
      '<rect x="10" y="35" width="15" height="15" fill="url(#numeric_layer)" />',
      '<text x="35" y="47" font-family="Liberation Sans" font-size="12" fill="black">Numeric Layer</text>',
      '',
      '<rect x="10" y="60" width="15" height="15" fill="url(#category_layer)" />',
      '<text x="35" y="72" font-family="Liberation Sans" font-size="12" fill="black">Category Layer</text>',
      '',
      '</svg>',
    ];

    expect(lines).toEqual(expected);
  });
});
