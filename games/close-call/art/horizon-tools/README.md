How the far city was made (`art/horizon*`, shown by `js/horizon/`).

1. `capture.py ROAD` opens the running game, builds every chunk of the map once and writes down what stands on it.
2. `bare.mjs` finds the empty ground, `taken.mjs` what is already there, `pack.mjs` fills it and packs the lists.
3. `pics.py` photographs each building for the pictures shown far away. `snap.py` takes test pictures.

They need `WORK` set to a folder for the files in between, the game served at the port named in each script, and
`shot.swift` built into `$WORK/wk/shot` (`swiftc -O shot.swift -o shot`), a small macOS window that opens a page and photographs it.
