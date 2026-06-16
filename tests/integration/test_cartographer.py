from gltest import get_contract_factory
from gltest.assertions import tx_execution_succeeded

BIOMES = [
    "OCEAN",
    "COAST",
    "PLAINS",
    "FOREST",
    "DESERT",
    "MOUNTAIN",
    "MARSH",
    "TUNDRA",
    "VOLCANIC",
    "RUINS",
]


def test_chart_consensus():
    factory = get_contract_factory("Cartographer")
    contract = factory.deploy(args=[])  # deployer is the owner; origin tile planted

    # The origin tile exists at "0,0" deterministically (no AI).
    origin = contract.get_tile(args=[0, 0]).call()
    assert origin["biome"] == "PLAINS"
    assert origin["name"] == "Origin"

    before = contract.get_stats(args=[]).call()
    tiles_before = int(before["tiles"])
    assert tiles_before == 1

    # The AI consensus write: chart a square adjacent to the origin frontier.
    # The Cartographer GENERATES the terrain; validators must agree on the
    # biome exactly. Name and note are leader flavor.
    rc = contract.chart(
        args=[
            1,
            0,
            "Scouting east of the origin lowlands, expecting open grassland giving way to gentle hills.",
        ]
    ).transact()
    assert tx_execution_succeeded(rc)

    after = contract.get_stats(args=[]).call()
    assert int(after["tiles"]) == tiles_before + 1

    tile = contract.get_tile(args=[1, 0]).call()
    assert tile["x"] == 1
    assert tile["y"] == 0
    assert tile["biome"] in BIOMES
    print(f"\nCartographer inked biome at (1,0): {tile['biome']} -> {tile['name']}")

    # The new tile is present in the paged insertion-order listing.
    listing = contract.get_tiles(args=[0]).call()
    keys = {(t["x"], t["y"]) for t in listing}
    assert (0, 0) in keys
    assert (1, 0) in keys
