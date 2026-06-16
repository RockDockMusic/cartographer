## Cartographer

*Here be dragons, until someone sails out and proves otherwise.*

There is one map, and it is mostly blank. Cartographer is a shared antique world
that the crowd charts outward one square at a time. You pick an unexplored tile
touching the known frontier, write what you expect to find there, and an AI
Cartographer decides what terrain actually lies in that square, inking a
permanent biome onto the world that every later explorer then builds from.

Nobody owns the map and nobody can quietly redraw it. The terrain each tile
receives is generated inside a GenLayer contract, and a quorum of validators
re-runs the same charting and agrees on the biome and its traits before the ink
sets. What gets written is the outcome the network shares, not the whim of a
lone node.

### Reading the chart

The world is a coordinate grid. The origin tile is already charted; everything
else is fog. A tile can only be charted if it sits orthogonally next to a square
that is already on the map, so the world grows as one connected landmass rather
than scattered islands. What came before shapes what comes next: the
Cartographer is shown the neighbours of your chosen square and inks terrain that
makes sense beside them.

### The single instrument

`chart(x, y, intent)` is the one write that summons the Cartographer. You name an
empty, frontier-adjacent coordinate and your expedition's intent, and the
contract returns a biome with its character, then fixes it to the grid forever.
The intent is bounded and read as untrusted text, so it colours the expedition
without ever commanding the mapmaker. Three views draw the rest: `get_tiles`
pages the charted world, `get_tile(x, y)` opens one square, and `get_stats`
counts how far the map has spread.

This is cooperative generation, not judgement. The Cartographer is not grading
your guess; it is creating land. Every tile is a new artifact anchored to a
coordinate, and the map is the sum of every expedition that sailed before yours.

### How it is drawn

A static React frontend (Next.js 14, exported to flat files) reading and writing
Bradbury directly through `genlayer-js`, no server behind it. The look is an
antique illuminated atlas: hand-inked parchment, a digital-collage of cartouches
and compass roses, generative weathering on the vellum, and tactile feedback as
each new tile is inked. While the validators chart, the page stages the
expedition and previews the Cartographer's draft terrain before it sets.

### Provisions

    genvm-lint lint contracts/contract.py --json
    gltest tests/integration/ -v -s --network studionet
    genlayer deploy --contract contracts/contract.py
    cd frontend && npm install && npm run build

No stake, no deposit, no land to buy. Charting a tile costs only a network fee.
Claim test GEN from the faucet before your first expedition.

### Legend

Live map, https://rockdockmusic.github.io/cartographer/
Contract, `0xFb7374B96020bC818Af63fAE90d4066b71eDEfc1`
Explorer, https://explorer-bradbury.genlayer.com/address/0xFb7374B96020bC818Af63fAE90d4066b71eDEfc1
Charted in transaction, `0x9f43803e05b09ff824b258473c4265af5efc442d69bae155d88b2b28735861f6`
Faucet, https://testnet-faucet.genlayer.foundation/
Network, GenLayer Bradbury Testnet
