from analytics.market_metadata import market_metadata


def test_market_metadata_has_valid_unique_coordinates_and_weights():
    metadata = market_metadata()
    assert metadata["market"].is_unique
    assert metadata["latitude"].between(6, 38).all()
    assert metadata["longitude"].between(68, 98).all()
    assert metadata["population_weight"].gt(0).all()
    assert len(metadata) >= 27
