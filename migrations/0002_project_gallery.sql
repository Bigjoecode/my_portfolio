-- Screenshot / proof gallery for case studies. One image per line: "media-key|caption".
ALTER TABLE projects ADD COLUMN gallery TEXT NOT NULL DEFAULT '';
