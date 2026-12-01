import type { AudioFeatures, LibraryDataset, SavedTrack } from './types';
import { mapGenresToMacro } from './clustering';

interface SeedTrack {
  name: string;
  artist: string;
  album: string;
  releaseYear: number;
  popularity: number;
  durationSec: number;
  explicit?: boolean;
  genres: string[];
  audio: AudioFeatures;
}

interface EraBlueprint {
  startDate: string; // YYYY-MM-DD
  endDate: string;
  tracks: SeedTrack[];
}

const DEMO_BLUEPRINTS: EraBlueprint[] = [
  // Era 1: 2020 - mid 2021 — Bedroom Indie & Dream Pop
  {
    startDate: '2020-02-10',
    endDate: '2021-06-25',
    tracks: [
      {
        name: 'Show Me How',
        artist: 'Men I Trust',
        album: 'Oncle Jazz',
        releaseYear: 2019,
        popularity: 76,
        durationSec: 215,
        genres: ['dream pop', 'bedroom pop', 'indie pop'],
        audio: { energy: 0.42, valence: 0.56, danceability: 0.72, acousticness: 0.38, instrumentalness: 0.24, tempo: 112 }
      },
      {
        name: 'Space Song',
        artist: 'Beach House',
        album: 'Depression Cherry',
        releaseYear: 2015,
        popularity: 84,
        durationSec: 320,
        genres: ['dream pop', 'shoegaze', 'indie pop'],
        audio: { energy: 0.58, valence: 0.31, danceability: 0.48, acousticness: 0.21, instrumentalness: 0.12, tempo: 147 }
      },
      {
        name: 'Archie, Marry Me',
        artist: 'Alvvays',
        album: 'Alvvays',
        releaseYear: 2014,
        popularity: 71,
        durationSec: 197,
        genres: ['indie pop', 'dream pop', 'shoegaze'],
        audio: { energy: 0.67, valence: 0.61, danceability: 0.49, acousticness: 0.08, instrumentalness: 0.03, tempo: 120 }
      },
      {
        name: 'Bags',
        artist: 'Clairo',
        album: 'Immunity',
        releaseYear: 2019,
        popularity: 79,
        durationSec: 260,
        genres: ['bedroom pop', 'indie pop'],
        audio: { energy: 0.54, valence: 0.52, danceability: 0.61, acousticness: 0.28, instrumentalness: 0.04, tempo: 105 }
      },
      {
        name: 'When the Sun Hits',
        artist: 'Slowdive',
        album: 'Souvlaki',
        releaseYear: 1993,
        popularity: 74,
        durationSec: 287,
        genres: ['shoegaze', 'dream pop', 'alternative rock'],
        audio: { energy: 0.69, valence: 0.34, danceability: 0.37, acousticness: 0.05, instrumentalness: 0.31, tempo: 132 }
      },
      {
        name: 'Let It Happen',
        artist: 'Tame Impala',
        album: 'Currents',
        releaseYear: 2015,
        popularity: 85,
        durationSec: 467,
        genres: ['psychedelic pop', 'indie rock', 'neo-psychedelia'],
        audio: { energy: 0.72, valence: 0.58, danceability: 0.60, acousticness: 0.02, instrumentalness: 0.22, tempo: 125 }
      },
      {
        name: 'Chamber of Reflection',
        artist: 'Mac DeMarco',
        album: 'Salad Days',
        releaseYear: 2014,
        popularity: 82,
        durationSec: 231,
        genres: ['slacker rock', 'bedroom pop', 'indie rock'],
        audio: { energy: 0.46, valence: 0.41, danceability: 0.54, acousticness: 0.19, instrumentalness: 0.16, tempo: 130 }
      },
      {
        name: 'Myth',
        artist: 'Beach House',
        album: 'Bloom',
        releaseYear: 2012,
        popularity: 73,
        durationSec: 258,
        genres: ['dream pop', 'shoegaze', 'indie pop'],
        audio: { energy: 0.63, valence: 0.39, danceability: 0.44, acousticness: 0.14, instrumentalness: 0.08, tempo: 121 }
      },
      {
        name: 'Tailwhip',
        artist: 'Men I Trust',
        album: 'Oncle Jazz',
        releaseYear: 2019,
        popularity: 68,
        durationSec: 225,
        genres: ['dream pop', 'bedroom pop', 'indie pop'],
        audio: { energy: 0.51, valence: 0.69, danceability: 0.78, acousticness: 0.22, instrumentalness: 0.19, tempo: 116 }
      },
      {
        name: 'Dreams Tonite',
        artist: 'Alvvays',
        album: 'Antisocialites',
        releaseYear: 2017,
        popularity: 69,
        durationSec: 196,
        genres: ['dream pop', 'indie pop'],
        audio: { energy: 0.57, valence: 0.44, danceability: 0.52, acousticness: 0.06, instrumentalness: 0.02, tempo: 118 }
      },
      {
        name: 'Apocalypse',
        artist: 'Cigarettes After Sex',
        album: 'Cigarettes After Sex',
        releaseYear: 2017,
        popularity: 86,
        durationSec: 290,
        genres: ['dream pop', 'shoegaze', 'ambient pop'],
        audio: { energy: 0.36, valence: 0.21, danceability: 0.42, acousticness: 0.32, instrumentalness: 0.18, tempo: 94 }
      },
      {
        name: 'Lovers Rock',
        artist: 'TV Girl',
        album: 'French Exit',
        releaseYear: 2014,
        popularity: 88,
        durationSec: 213,
        genres: ['bedroom pop', 'indie pop'],
        audio: { energy: 0.59, valence: 0.64, danceability: 0.67, acousticness: 0.11, instrumentalness: 0.04, tempo: 105 }
      },
      {
        name: 'Sofia',
        artist: 'Clairo',
        album: 'Immunity',
        releaseYear: 2019,
        popularity: 83,
        durationSec: 188,
        genres: ['bedroom pop', 'indie pop'],
        audio: { energy: 0.61, valence: 0.66, danceability: 0.74, acousticness: 0.49, instrumentalness: 0.02, tempo: 113 }
      },
      {
        name: 'Sugar for the Pill',
        artist: 'Slowdive',
        album: 'Slowdive',
        releaseYear: 2017,
        popularity: 64,
        durationSec: 271,
        genres: ['shoegaze', 'dream pop'],
        audio: { energy: 0.53, valence: 0.35, danceability: 0.51, acousticness: 0.09, instrumentalness: 0.26, tempo: 122 }
      },
      {
        name: 'Fade Into You',
        artist: 'Mazzy Star',
        album: 'So Tonight That I Might See',
        releaseYear: 1993,
        popularity: 81,
        durationSec: 295,
        genres: ['dream pop', 'shoegaze', 'indie rock'],
        audio: { energy: 0.34, valence: 0.29, danceability: 0.41, acousticness: 0.46, instrumentalness: 0.09, tempo: 103 }
      },
      {
        name: 'Feels Like We Only Go Backwards',
        artist: 'Tame Impala',
        album: 'Lonerism',
        releaseYear: 2012,
        popularity: 79,
        durationSec: 192,
        genres: ['psychedelic pop', 'indie rock'],
        audio: { energy: 0.68, valence: 0.52, danceability: 0.50, acousticness: 0.05, instrumentalness: 0.07, tempo: 149 }
      },
      {
        name: 'Freaking Out the Neighborhood',
        artist: 'Mac DeMarco',
        album: '2',
        releaseYear: 2012,
        popularity: 77,
        durationSec: 173,
        genres: ['slacker rock', 'indie rock', 'bedroom pop'],
        audio: { energy: 0.64, valence: 0.76, danceability: 0.68, acousticness: 0.24, instrumentalness: 0.01, tempo: 136 }
      },
      {
        name: 'Numb',
        artist: 'Men I Trust',
        album: 'Oncle Jazz',
        releaseYear: 2019,
        popularity: 72,
        durationSec: 217,
        genres: ['dream pop', 'bedroom pop'],
        audio: { energy: 0.38, valence: 0.48, danceability: 0.73, acousticness: 0.31, instrumentalness: 0.29, tempo: 108 }
      }
    ]
  },

  // Era 2: late 2021 - 2022 — UK Garage, House & Melodic Electronic
  {
    startDate: '2021-08-12',
    endDate: '2022-12-18',
    tracks: [
      {
        name: 'Glue',
        artist: 'Bicep',
        album: 'Bicep',
        releaseYear: 2017,
        popularity: 76,
        durationSec: 269,
        genres: ['uk electronic', 'melodic house', 'breakbeat'],
        audio: { energy: 0.79, valence: 0.46, danceability: 0.71, acousticness: 0.03, instrumentalness: 0.82, tempo: 130 }
      },
      {
        name: 'Marea (we’ve lost dancing)',
        artist: 'Fred again..',
        album: 'Actual Life',
        releaseYear: 2021,
        popularity: 81,
        durationSec: 285,
        genres: ['uk garage', 'house', 'electronic'],
        audio: { energy: 0.74, valence: 0.49, danceability: 0.76, acousticness: 0.06, instrumentalness: 0.14, tempo: 123 }
      },
      {
        name: 'Baby Again..',
        artist: 'Fred again..',
        album: 'Single',
        releaseYear: 2022,
        popularity: 75,
        durationSec: 319,
        explicit: true,
        genres: ['uk garage', 'house', 'electronic'],
        audio: { energy: 0.84, valence: 0.58, danceability: 0.81, acousticness: 0.02, instrumentalness: 0.36, tempo: 128 }
      },
      {
        name: 'Two Thousand and Seventeen',
        artist: 'Four Tet',
        album: 'New Energy',
        releaseYear: 2017,
        popularity: 66,
        durationSec: 252,
        genres: ['electronic', 'idm', 'microhouse'],
        audio: { energy: 0.61, valence: 0.54, danceability: 0.73, acousticness: 0.18, instrumentalness: 0.88, tempo: 118 }
      },
      {
        name: 'So U Kno',
        artist: 'Overmono',
        album: 'Cash Romantic',
        releaseYear: 2021,
        popularity: 67,
        durationSec: 283,
        genres: ['uk garage', 'breakbeat', 'electronic'],
        audio: { energy: 0.82, valence: 0.41, danceability: 0.79, acousticness: 0.02, instrumentalness: 0.64, tempo: 132 }
      },
      {
        name: 'Gosh',
        artist: 'Jamie xx',
        album: 'In Colour',
        releaseYear: 2015,
        popularity: 69,
        durationSec: 291,
        genres: ['uk garage', 'electronic', 'future garage'],
        audio: { energy: 0.78, valence: 0.38, danceability: 0.69, acousticness: 0.04, instrumentalness: 0.71, tempo: 126 }
      },
      {
        name: 'Can’t Do Without You',
        artist: 'Caribou',
        album: 'Our Love',
        releaseYear: 2014,
        popularity: 70,
        durationSec: 236,
        genres: ['electronic', 'indietronica', 'house'],
        audio: { energy: 0.76, valence: 0.62, danceability: 0.75, acousticness: 0.08, instrumentalness: 0.44, tempo: 124 }
      },
      {
        name: 'Apricots',
        artist: 'Bicep',
        album: 'Isles',
        releaseYear: 2021,
        popularity: 71,
        durationSec: 246,
        genres: ['melodic house', 'breakbeat', 'uk electronic'],
        audio: { energy: 0.75, valence: 0.44, danceability: 0.68, acousticness: 0.05, instrumentalness: 0.58, tempo: 129 }
      },
      {
        name: 'LesAlpx',
        artist: 'Floating Points',
        album: 'Crush',
        releaseYear: 2019,
        popularity: 58,
        durationSec: 280,
        genres: ['electronic', 'idm', 'techno'],
        audio: { energy: 0.81, valence: 0.36, danceability: 0.74, acousticness: 0.02, instrumentalness: 0.91, tempo: 128 }
      },
      {
        name: 'Loud Places',
        artist: 'Jamie xx',
        album: 'In Colour',
        releaseYear: 2015,
        popularity: 72,
        durationSec: 283,
        genres: ['uk garage', 'electronic', 'indietronica'],
        audio: { energy: 0.68, valence: 0.55, danceability: 0.72, acousticness: 0.14, instrumentalness: 0.21, tempo: 116 }
      },
      {
        name: 'Good Lies',
        artist: 'Overmono',
        album: 'Good Lies',
        releaseYear: 2022,
        popularity: 64,
        durationSec: 194,
        genres: ['uk garage', 'breakbeat', 'electronic'],
        audio: { energy: 0.77, valence: 0.43, danceability: 0.76, acousticness: 0.03, instrumentalness: 0.52, tempo: 133 }
      },
      {
        name: 'Delilah (pull me out of this)',
        artist: 'Fred again..',
        album: 'Actual Life 3',
        releaseYear: 2022,
        popularity: 80,
        durationSec: 250,
        genres: ['uk garage', 'house', 'electronic'],
        audio: { energy: 0.85, valence: 0.53, danceability: 0.78, acousticness: 0.04, instrumentalness: 0.09, tempo: 134 }
      },
      {
        name: 'Only Human',
        artist: 'Four Tet',
        album: 'Sixteen Oceans',
        releaseYear: 2019,
        popularity: 63,
        durationSec: 274,
        genres: ['electronic', 'house', 'microhouse'],
        audio: { energy: 0.73, valence: 0.64, danceability: 0.83, acousticness: 0.05, instrumentalness: 0.61, tempo: 124 }
      },
      {
        name: 'Sun',
        artist: 'Caribou',
        album: 'Swim',
        releaseYear: 2010,
        popularity: 62,
        durationSec: 344,
        genres: ['electronic', 'house', 'indietronica'],
        audio: { energy: 0.80, valence: 0.66, danceability: 0.79, acousticness: 0.04, instrumentalness: 0.68, tempo: 125 }
      },
      {
        name: 'Windowlicker',
        artist: 'Aphex Twin',
        album: 'Windowlicker',
        releaseYear: 1999,
        popularity: 65,
        durationSec: 367,
        genres: ['idm', 'electronic', 'ambient techno'],
        audio: { energy: 0.72, valence: 0.42, danceability: 0.68, acousticness: 0.06, instrumentalness: 0.79, tempo: 126 }
      },
      {
        name: 'Atlas',
        artist: 'Bicep',
        album: 'Isles',
        releaseYear: 2020,
        popularity: 68,
        durationSec: 325,
        genres: ['melodic house', 'uk electronic', 'breakbeat'],
        audio: { energy: 0.81, valence: 0.47, danceability: 0.72, acousticness: 0.02, instrumentalness: 0.74, tempo: 132 }
      },
      {
        name: 'Tondo',
        artist: 'Disclosure',
        album: 'ENERGY',
        releaseYear: 2020,
        popularity: 66,
        durationSec: 328,
        genres: ['house', 'uk garage', 'electronic'],
        audio: { energy: 0.86, valence: 0.74, danceability: 0.84, acousticness: 0.03, instrumentalness: 0.41, tempo: 126 }
      },
      {
        name: 'Baddy On The Floor',
        artist: 'Jamie xx',
        album: 'In Waves',
        releaseYear: 2022,
        popularity: 67,
        durationSec: 222,
        genres: ['house', 'uk garage', 'electronic'],
        audio: { energy: 0.83, valence: 0.72, danceability: 0.85, acousticness: 0.02, instrumentalness: 0.39, tempo: 127 }
      }
    ]
  },

  // Era 3: 2023 - early 2024 — Neo-Soul, Jazz Rap & Alternative Hip-Hop
  {
    startDate: '2023-02-04',
    endDate: '2024-04-20',
    tracks: [
      {
        name: 'Rapp Snitch Knishes',
        artist: 'MF DOOM',
        album: 'MM..FOOD',
        releaseYear: 2004,
        popularity: 82,
        durationSec: 172,
        explicit: true,
        genres: ['abstract hip hop', 'boom bap', 'jazz rap'],
        audio: { energy: 0.64, valence: 0.72, danceability: 0.77, acousticness: 0.14, instrumentalness: 0.02, tempo: 94 }
      },
      {
        name: 'Introvert',
        artist: 'Little Simz',
        album: 'Sometimes I Might Be Introvert',
        releaseYear: 2021,
        popularity: 69,
        durationSec: 362,
        explicit: true,
        genres: ['uk hip hop', 'jazz rap', 'conscious hip hop'],
        audio: { energy: 0.73, valence: 0.44, danceability: 0.63, acousticness: 0.19, instrumentalness: 0.04, tempo: 92 }
      },
      {
        name: 'Come Down',
        artist: 'Anderson .Paak',
        album: 'Malibu',
        releaseYear: 2016,
        popularity: 74,
        durationSec: 176,
        explicit: true,
        genres: ['neo soul', 'funk', 'hip hop'],
        audio: { energy: 0.81, valence: 0.84, danceability: 0.85, acousticness: 0.12, instrumentalness: 0.01, tempo: 99 }
      },
      {
        name: 'Nakamarra',
        artist: 'Hiatus Kaiyote',
        album: 'Tawk Tomahawk',
        releaseYear: 2012,
        popularity: 63,
        durationSec: 274,
        genres: ['neo soul', 'future soul', 'jazz'],
        audio: { energy: 0.56, valence: 0.61, danceability: 0.66, acousticness: 0.34, instrumentalness: 0.06, tempo: 86 }
      },
      {
        name: 'Electric Relaxation',
        artist: 'A Tribe Called Quest',
        album: 'Midnight Marauders',
        releaseYear: 1993,
        popularity: 77,
        durationSec: 226,
        explicit: true,
        genres: ['jazz rap', 'boom bap', 'east coast hip hop'],
        audio: { energy: 0.61, valence: 0.68, danceability: 0.84, acousticness: 0.16, instrumentalness: 0.01, tempo: 94 }
      },
      {
        name: 'Time Moves Slow',
        artist: 'BADBADNOTGOOD',
        album: 'IV',
        releaseYear: 2016,
        popularity: 73,
        durationSec: 273,
        genres: ['jazz', 'neo soul', 'jazz fusion'],
        audio: { energy: 0.47, valence: 0.41, danceability: 0.58, acousticness: 0.42, instrumentalness: 0.19, tempo: 78 }
      },
      {
        name: 'Shadow Man',
        artist: 'Noname',
        album: 'Telefone',
        releaseYear: 2016,
        popularity: 61,
        durationSec: 245,
        explicit: true,
        genres: ['jazz rap', 'conscious hip hop', 'neo soul'],
        audio: { energy: 0.48, valence: 0.59, danceability: 0.69, acousticness: 0.51, instrumentalness: 0.01, tempo: 88 }
      },
      {
        name: 'Accordion',
        artist: 'Madvillain',
        album: 'Madvillainy',
        releaseYear: 2004,
        popularity: 76,
        durationSec: 118,
        explicit: true,
        genres: ['abstract hip hop', 'jazz rap', 'boom bap'],
        audio: { energy: 0.58, valence: 0.64, danceability: 0.72, acousticness: 0.28, instrumentalness: 0.03, tempo: 96 }
      },
      {
        name: 'Them Changes',
        artist: 'Thundercat',
        album: 'Drunk',
        releaseYear: 2017,
        popularity: 79,
        durationSec: 188,
        genres: ['funk', 'neo soul', 'jazz fusion'],
        audio: { energy: 0.69, valence: 0.76, danceability: 0.82, acousticness: 0.17, instrumentalness: 0.09, tempo: 82 }
      },
      {
        name: 'Gorilla',
        artist: 'Little Simz',
        album: 'NO THANK YOU',
        releaseYear: 2022,
        popularity: 66,
        durationSec: 245,
        explicit: true,
        genres: ['uk hip hop', 'jazz rap', 'boom bap'],
        audio: { energy: 0.72, valence: 0.67, danceability: 0.79, acousticness: 0.21, instrumentalness: 0.01, tempo: 91 }
      },
      {
        name: 'Untitled (How Does It Feel)',
        artist: 'D’Angelo',
        album: 'Voodoo',
        releaseYear: 2000,
        popularity: 72,
        durationSec: 430,
        genres: ['neo soul', 'r&b', 'soul'],
        audio: { energy: 0.44, valence: 0.46, danceability: 0.62, acousticness: 0.37, instrumentalness: 0.04, tempo: 72 }
      },
      {
        name: '93 ’Til Infinity',
        artist: 'Souls Of Mischief',
        album: '93 ’Til Infinity',
        releaseYear: 1993,
        popularity: 76,
        durationSec: 286,
        explicit: true,
        genres: ['jazz rap', 'boom bap', 'hip hop'],
        audio: { energy: 0.62, valence: 0.71, danceability: 0.81, acousticness: 0.18, instrumentalness: 0.02, tempo: 88 }
      },
      {
        name: 'Didn’t Cha Know',
        artist: 'Erykah Badu',
        album: 'Mama’s Gun',
        releaseYear: 2000,
        popularity: 75,
        durationSec: 238,
        genres: ['neo soul', 'r&b', 'soul'],
        audio: { energy: 0.51, valence: 0.57, danceability: 0.74, acousticness: 0.29, instrumentalness: 0.02, tempo: 87 }
      },
      {
        name: 'Feather',
        artist: 'Nujabes',
        album: 'Modal Soul',
        releaseYear: 2005,
        popularity: 74,
        durationSec: 175,
        genres: ['jazz rap', 'boom bap', 'lo-fi hip hop'],
        audio: { energy: 0.63, valence: 0.69, danceability: 0.76, acousticness: 0.31, instrumentalness: 0.08, tempo: 93 }
      },
      {
        name: 'The Bird',
        artist: 'Anderson .Paak',
        album: 'Malibu',
        releaseYear: 2016,
        popularity: 68,
        durationSec: 217,
        genres: ['neo soul', 'r&b', 'hip hop'],
        audio: { energy: 0.58, valence: 0.53, danceability: 0.67, acousticness: 0.39, instrumentalness: 0.02, tempo: 85 }
      },
      {
        name: 'All Caps',
        artist: 'Madvillain',
        album: 'Madvillainy',
        releaseYear: 2004,
        popularity: 78,
        durationSec: 130,
        explicit: true,
        genres: ['abstract hip hop', 'boom bap', 'jazz rap'],
        audio: { energy: 0.71, valence: 0.62, danceability: 0.75, acousticness: 0.15, instrumentalness: 0.01, tempo: 90 }
      }
    ]
  },

  // Era 4: mid 2024 - mid 2025 — Post-Punk & Alt Rock Revival
  {
    startDate: '2024-06-05',
    endDate: '2025-07-18',
    tracks: [
      {
        name: 'Starburster',
        artist: 'Fontaines D.C.',
        album: 'Romance',
        releaseYear: 2024,
        popularity: 75,
        durationSec: 221,
        explicit: true,
        genres: ['post-punk', 'irish rock', 'indie rock'],
        audio: { energy: 0.84, valence: 0.41, danceability: 0.59, acousticness: 0.03, instrumentalness: 0.05, tempo: 112 }
      },
      {
        name: 'Jackie Down The Line',
        artist: 'Fontaines D.C.',
        album: 'Skinty Fia',
        releaseYear: 2022,
        popularity: 69,
        durationSec: 241,
        genres: ['post-punk', 'indie rock'],
        audio: { energy: 0.78, valence: 0.49, danceability: 0.55, acousticness: 0.05, instrumentalness: 0.04, tempo: 122 }
      },
      {
        name: 'Weird Fishes / Arpeggi',
        artist: 'Radiohead',
        album: 'In Rainbows',
        releaseYear: 2007,
        popularity: 79,
        durationSec: 318,
        genres: ['art rock', 'alternative rock', 'indie rock'],
        audio: { energy: 0.68, valence: 0.37, danceability: 0.49, acousticness: 0.14, instrumentalness: 0.21, tempo: 153 }
      },
      {
        name: 'Obstacle 1',
        artist: 'Interpol',
        album: 'Turn On The Bright Lights',
        releaseYear: 2002,
        popularity: 71,
        durationSec: 251,
        genres: ['post-punk', 'indie rock', 'alternative rock'],
        audio: { energy: 0.83, valence: 0.44, danceability: 0.53, acousticness: 0.02, instrumentalness: 0.16, tempo: 148 }
      },
      {
        name: 'Concorde',
        artist: 'Black Country, New Road',
        album: 'Ants From Up There',
        releaseYear: 2022,
        popularity: 63,
        durationSec: 363,
        genres: ['post-punk', 'art rock', 'chamber pop'],
        audio: { energy: 0.59, valence: 0.28, danceability: 0.34, acousticness: 0.44, instrumentalness: 0.12, tempo: 116 }
      },
      {
        name: 'Chaise Longue',
        artist: 'Wet Leg',
        album: 'Wet Leg',
        releaseYear: 2021,
        popularity: 74,
        durationSec: 196,
        explicit: true,
        genres: ['post-punk', 'indie rock', 'garage rock'],
        audio: { energy: 0.85, valence: 0.76, danceability: 0.74, acousticness: 0.04, instrumentalness: 0.02, tempo: 160 }
      },
      {
        name: 'Disorder',
        artist: 'Joy Division',
        album: 'Unknown Pleasures',
        releaseYear: 1979,
        popularity: 74,
        durationSec: 212,
        genres: ['post-punk', 'new wave', 'alternative rock'],
        audio: { energy: 0.86, valence: 0.54, danceability: 0.52, acousticness: 0.02, instrumentalness: 0.18, tempo: 166 }
      },
      {
        name: 'Jigsaw Falling Into Place',
        artist: 'Radiohead',
        album: 'In Rainbows',
        releaseYear: 2007,
        popularity: 78,
        durationSec: 248,
        genres: ['art rock', 'alternative rock'],
        audio: { energy: 0.82, valence: 0.51, danceability: 0.56, acousticness: 0.11, instrumentalness: 0.08, tempo: 165 }
      },
      {
        name: 'Marquee Moon',
        artist: 'Television',
        album: 'Marquee Moon',
        releaseYear: 1977,
        popularity: 64,
        durationSec: 640,
        genres: ['post-punk', 'art rock', 'punk'],
        audio: { energy: 0.74, valence: 0.61, danceability: 0.48, acousticness: 0.09, instrumentalness: 0.38, tempo: 119 }
      },
      {
        name: 'Favourite',
        artist: 'Fontaines D.C.',
        album: 'Romance',
        releaseYear: 2024,
        popularity: 73,
        durationSec: 256,
        genres: ['post-punk', 'indie rock'],
        audio: { energy: 0.81, valence: 0.65, danceability: 0.57, acousticness: 0.04, instrumentalness: 0.03, tempo: 141 }
      },
      {
        name: 'PDA',
        artist: 'Interpol',
        album: 'Turn On The Bright Lights',
        releaseYear: 2002,
        popularity: 64,
        durationSec: 300,
        genres: ['post-punk', 'indie rock'],
        audio: { energy: 0.84, valence: 0.39, danceability: 0.46, acousticness: 0.01, instrumentalness: 0.24, tempo: 144 }
      },
      {
        name: 'There Is a Light That Never Goes Out',
        artist: 'The Smiths',
        album: 'The Queen Is Dead',
        releaseYear: 1986,
        popularity: 83,
        durationSec: 244,
        genres: ['post-punk', 'indie rock', 'new wave'],
        audio: { energy: 0.71, valence: 0.68, danceability: 0.54, acousticness: 0.12, instrumentalness: 0.01, tempo: 136 }
      },
      {
        name: 'Nude',
        artist: 'Radiohead',
        album: 'In Rainbows',
        releaseYear: 2007,
        popularity: 72,
        durationSec: 255,
        genres: ['art rock', 'alternative rock'],
        audio: { energy: 0.39, valence: 0.22, danceability: 0.38, acousticness: 0.52, instrumentalness: 0.14, tempo: 127 }
      },
      {
        name: 'Boys Don’t Cry',
        artist: 'The Cure',
        album: 'Three Imaginary Boys',
        releaseYear: 1979,
        popularity: 81,
        durationSec: 155,
        genres: ['post-punk', 'new wave', 'alternative rock'],
        audio: { energy: 0.79, valence: 0.81, danceability: 0.61, acousticness: 0.08, instrumentalness: 0.01, tempo: 170 }
      },
      {
        name: 'The Place Where He Inserted the Blade',
        artist: 'Black Country, New Road',
        album: 'Ants From Up There',
        releaseYear: 2022,
        popularity: 64,
        durationSec: 433,
        genres: ['post-punk', 'art rock', 'chamber pop'],
        audio: { energy: 0.56, valence: 0.31, danceability: 0.36, acousticness: 0.48, instrumentalness: 0.09, tempo: 108 }
      }
    ]
  },

  // Era 5: late 2025 - 2026 — Ambient, Modern Jazz & Acoustic Folk
  {
    startDate: '2025-09-02',
    endDate: '2026-11-24',
    tracks: [
      {
        name: 'Says',
        artist: 'Nils Frahm',
        album: 'Spaces',
        releaseYear: 2013,
        popularity: 64,
        durationSec: 498,
        genres: ['ambient', 'neoclassical', 'instrumental'],
        audio: { energy: 0.36, valence: 0.21, danceability: 0.32, acousticness: 0.64, instrumentalness: 0.94, tempo: 118 }
      },
      {
        name: 'Space 1.8 (Space 1)',
        artist: 'Nala Sinephro',
        album: 'Space 1.8',
        releaseYear: 2021,
        popularity: 56,
        durationSec: 244,
        genres: ['ambient jazz', 'ambient', 'instrumental'],
        audio: { energy: 0.21, valence: 0.19, danceability: 0.24, acousticness: 0.81, instrumentalness: 0.96, tempo: 84 }
      },
      {
        name: 'Merry Christmas Mr. Lawrence',
        artist: 'Ryuichi Sakamoto',
        album: 'Playing the Piano',
        releaseYear: 1983,
        popularity: 73,
        durationSec: 282,
        genres: ['neoclassical', 'ambient', 'piano'],
        audio: { energy: 0.24, valence: 0.29, danceability: 0.35, acousticness: 0.95, instrumentalness: 0.92, tempo: 102 }
      },
      {
        name: 'anything',
        artist: 'Adrianne Lenker',
        album: 'songs',
        releaseYear: 2020,
        popularity: 74,
        durationSec: 202,
        genres: ['indie folk', 'acoustic', 'singer-songwriter'],
        audio: { energy: 0.28, valence: 0.36, danceability: 0.49, acousticness: 0.91, instrumentalness: 0.04, tempo: 108 }
      },
      {
        name: 'Holocene',
        artist: 'Bon Iver',
        album: 'Bon Iver',
        releaseYear: 2011,
        popularity: 78,
        durationSec: 336,
        genres: ['indie folk', 'chamber folk', 'acoustic'],
        audio: { energy: 0.35, valence: 0.24, danceability: 0.43, acousticness: 0.84, instrumentalness: 0.12, tempo: 147 }
      },
      {
        name: 'Mystery of Love',
        artist: 'Sufjan Stevens',
        album: 'Call Me By Your Name',
        releaseYear: 2017,
        popularity: 80,
        durationSec: 248,
        genres: ['indie folk', 'chamber folk', 'acoustic'],
        audio: { energy: 0.29, valence: 0.31, danceability: 0.46, acousticness: 0.92, instrumentalness: 0.09, tempo: 126 }
      },
      {
        name: 'Black Classical Music',
        artist: 'Yussef Dayes',
        album: 'Black Classical Music',
        releaseYear: 2023,
        popularity: 60,
        durationSec: 318,
        genres: ['uk jazz', 'ambient jazz', 'instrumental'],
        audio: { energy: 0.52, valence: 0.44, danceability: 0.56, acousticness: 0.58, instrumentalness: 0.84, tempo: 96 }
      },
      {
        name: 'Music for Airports 1/1',
        artist: 'Brian Eno',
        album: 'Ambient 1: Music for Airports',
        releaseYear: 1978,
        popularity: 62,
        durationSec: 520,
        genres: ['ambient', 'minimalism', 'instrumental'],
        audio: { energy: 0.12, valence: 0.16, danceability: 0.18, acousticness: 0.94, instrumentalness: 0.98, tempo: 76 }
      },
      {
        name: 'Pink Moon',
        artist: 'Nick Drake',
        album: 'Pink Moon',
        releaseYear: 1972,
        popularity: 74,
        durationSec: 125,
        genres: ['folk', 'acoustic', 'singer-songwriter'],
        audio: { energy: 0.26, valence: 0.39, danceability: 0.51, acousticness: 0.96, instrumentalness: 0.05, tempo: 109 }
      },
      {
        name: 'Simulation Swarm',
        artist: 'Big Thief',
        album: 'Dragon New Warm Mountain I Believe in You',
        releaseYear: 2022,
        popularity: 67,
        durationSec: 252,
        genres: ['indie folk', 'folk rock', 'acoustic'],
        audio: { energy: 0.49, valence: 0.52, danceability: 0.58, acousticness: 0.72, instrumentalness: 0.03, tempo: 112 }
      },
      {
        name: 'Continuum',
        artist: 'Nala Sinephro',
        album: 'Endlessness',
        releaseYear: 2024,
        popularity: 54,
        durationSec: 306,
        genres: ['ambient jazz', 'ambient', 'instrumental'],
        audio: { energy: 0.25, valence: 0.24, danceability: 0.27, acousticness: 0.79, instrumentalness: 0.95, tempo: 88 }
      },
      {
        name: 'Ambre',
        artist: 'Nils Frahm',
        album: 'Wintermusik',
        releaseYear: 2009,
        popularity: 63,
        durationSec: 229,
        genres: ['neoclassical', 'ambient', 'piano'],
        audio: { energy: 0.14, valence: 0.18, danceability: 0.28, acousticness: 0.98, instrumentalness: 0.97, tempo: 74 }
      },
      {
        name: 're: Stacks',
        artist: 'Bon Iver',
        album: 'For Emma, Forever Ago',
        releaseYear: 2007,
        popularity: 71,
        durationSec: 401,
        genres: ['indie folk', 'acoustic', 'singer-songwriter'],
        audio: { energy: 0.19, valence: 0.21, danceability: 0.39, acousticness: 0.95, instrumentalness: 0.06, tempo: 82 }
      },
      {
        name: 'not a lot, just forever',
        artist: 'Adrianne Lenker',
        album: 'songs',
        releaseYear: 2020,
        popularity: 68,
        durationSec: 253,
        genres: ['indie folk', 'acoustic', 'singer-songwriter'],
        audio: { energy: 0.24, valence: 0.33, danceability: 0.46, acousticness: 0.93, instrumentalness: 0.03, tempo: 104 }
      },
      {
        name: 'Andata',
        artist: 'Ryuichi Sakamoto',
        album: 'async',
        releaseYear: 2017,
        popularity: 59,
        durationSec: 271,
        genres: ['ambient', 'neoclassical', 'instrumental'],
        audio: { energy: 0.18, valence: 0.14, danceability: 0.21, acousticness: 0.89, instrumentalness: 0.96, tempo: 72 }
      }
    ]
  }
];

export function createDemoDataset(): LibraryDataset {
  const tracks: SavedTrack[] = [];
  let seq = 1;

  for (const era of DEMO_BLUEPRINTS) {
    const startMs = new Date(`${era.startDate}T12:00:00Z`).getTime();
    const endMs = new Date(`${era.endDate}T12:00:00Z`).getTime();
    const count = era.tracks.length;

    era.tracks.forEach((seed, idx) => {
      const ratio = count <= 1 ? 0.5 : idx / (count - 1);
      // Deterministic gentle jitter so dates look organic rather than robotically spaced
      const jitterDays = ((seq * 13) % 11) - 5;
      const addedTimestamp = Math.min(
        endMs,
        Math.max(startMs, Math.round(startMs + (endMs - startMs) * ratio + jitterDays * 86400000))
      );
      const d = new Date(addedTimestamp);
      const addedYear = d.getUTCFullYear();
      const addedMonthKey = `${addedYear}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;

      tracks.push({
        id: `demo-track-${seq++}`,
        name: seed.name,
        artists: [{ id: `demo-artist-${seed.artist.toLowerCase().replace(/\W+/g, '-')}`, name: seed.artist }],
        albumName: seed.album,
        albumImage: null,
        releaseDate: `${seed.releaseYear}-01-01`,
        releaseYear: seed.releaseYear,
        addedAt: d.toISOString(),
        addedTimestamp,
        addedYear,
        addedMonthKey,
        popularity: seed.popularity,
        durationMs: seed.durationSec * 1000,
        explicit: Boolean(seed.explicit),
        spotifyUrl: null,
        genres: seed.genres,
        macroGenres: mapGenresToMacro(seed.genres),
        audioFeatures: seed.audio
      });
    });
  }

  tracks.sort((a, b) => a.addedTimestamp - b.addedTimestamp);

  return {
    source: 'demo',
    fetchedAt: new Date().toISOString(),
    userDisplayName: 'Sample Archive',
    hasAudioFeatures: true,
    tracks
  };
}
