"""Backend API tests for Wallpaper app (Pexels proxy + Favorites)."""
import uuid
import pytest


# ---------- Health ----------
class TestHealth:
    def test_root(self, api_client, base_url):
        r = api_client.get(f"{base_url}/api/")
        assert r.status_code == 200, r.text
        data = r.json()
        assert data.get("ok") is True


# ---------- Photos ----------
class TestPhotos:
    def test_curated_photos(self, api_client, base_url):
        r = api_client.get(f"{base_url}/api/photos/curated?page=1&per_page=10")
        assert r.status_code == 200, r.text
        data = r.json()
        for key in ("page", "per_page", "total_results", "next_page", "photos"):
            assert key in data, f"missing key {key}"
        assert isinstance(data["photos"], list)
        assert len(data["photos"]) > 0, "no photos returned"
        p = data["photos"][0]
        for k in ("id", "width", "height", "url", "src"):
            assert k in p, f"photo missing {k}"
        for s in ("full", "medium", "thumb"):
            assert p["src"].get(s), f"photo.src.{s} missing"

    def test_curated_pagination(self, api_client, base_url):
        r1 = api_client.get(f"{base_url}/api/photos/curated?page=1&per_page=5")
        r2 = api_client.get(f"{base_url}/api/photos/curated?page=2&per_page=5")
        assert r1.status_code == 200 and r2.status_code == 200
        d1, d2 = r1.json(), r2.json()
        assert d1["page"] == 1 and d2["page"] == 2
        ids1 = {p["id"] for p in d1["photos"]}
        ids2 = {p["id"] for p in d2["photos"]}
        assert ids1 != ids2, "pages returned same IDs"

    def test_search_photos_nature(self, api_client, base_url):
        r = api_client.get(f"{base_url}/api/photos/search?query=nature&per_page=10")
        assert r.status_code == 200, r.text
        data = r.json()
        assert "photos" in data and len(data["photos"]) > 0
        assert data["total_results"] > 0

    def test_search_photos_requires_query(self, api_client, base_url):
        r = api_client.get(f"{base_url}/api/photos/search")
        assert r.status_code == 422


# ---------- Videos ----------
class TestVideos:
    def test_popular_videos(self, api_client, base_url):
        r = api_client.get(f"{base_url}/api/videos/popular?page=1&per_page=8")
        assert r.status_code == 200, r.text
        data = r.json()
        for k in ("page", "per_page", "total_results", "videos"):
            assert k in data
        assert len(data["videos"]) > 0
        v = data["videos"][0]
        assert v.get("src") and v["src"].get("url"), "video src.url missing"
        assert v.get("poster"), "video poster missing"

    def test_videos_search_ocean(self, api_client, base_url):
        r = api_client.get(f"{base_url}/api/videos/search?query=ocean&per_page=8")
        assert r.status_code == 200, r.text
        data = r.json()
        assert len(data["videos"]) > 0
        assert all(v.get("src") for v in data["videos"]) or any(v.get("src") for v in data["videos"])


# ---------- Favorites ----------
@pytest.fixture(scope="class")
def device_id():
    return f"TEST_device_{uuid.uuid4().hex[:8]}"


class TestFavorites:
    media_id = "TEST_photo_123456"

    def test_add_favorite(self, api_client, base_url, device_id):
        payload = {
            "device_id": device_id,
            "media_id": self.media_id,
            "media_type": "photo",
            "data": {"alt": "test", "full": "https://example.com/a.jpg"},
        }
        r = api_client.post(f"{base_url}/api/favorites", json=payload)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["device_id"] == device_id
        assert body["media_id"] == self.media_id
        assert body["media_type"] == "photo"
        assert body["data"]["alt"] == "test"

    def test_list_includes_added(self, api_client, base_url, device_id):
        r = api_client.get(f"{base_url}/api/favorites?device_id={device_id}")
        assert r.status_code == 200
        items = r.json()
        ids = [i["media_id"] for i in items]
        assert self.media_id in ids

    def test_add_idempotent_upsert(self, api_client, base_url, device_id):
        payload = {
            "device_id": device_id,
            "media_id": self.media_id,
            "media_type": "photo",
            "data": {"alt": "updated"},
        }
        r = api_client.post(f"{base_url}/api/favorites", json=payload)
        assert r.status_code == 200
        # verify list still has exactly one
        r2 = api_client.get(f"{base_url}/api/favorites?device_id={device_id}")
        items = [i for i in r2.json() if i["media_id"] == self.media_id]
        assert len(items) == 1, f"expected 1 entry, got {len(items)}"
        assert items[0]["data"]["alt"] == "updated"

    def test_invalid_media_type(self, api_client, base_url, device_id):
        r = api_client.post(
            f"{base_url}/api/favorites",
            json={
                "device_id": device_id,
                "media_id": "x",
                "media_type": "audio",
                "data": {},
            },
        )
        assert r.status_code == 400

    def test_delete_favorite(self, api_client, base_url, device_id):
        r = api_client.delete(
            f"{base_url}/api/favorites?device_id={device_id}"
            f"&media_id={self.media_id}&media_type=photo"
        )
        assert r.status_code == 200
        assert r.json().get("deleted") == 1
        # verify removed
        r2 = api_client.get(f"{base_url}/api/favorites?device_id={device_id}")
        ids = [i["media_id"] for i in r2.json()]
        assert self.media_id not in ids

    def test_delete_idempotent(self, api_client, base_url, device_id):
        r = api_client.delete(
            f"{base_url}/api/favorites?device_id={device_id}"
            f"&media_id={self.media_id}&media_type=photo"
        )
        assert r.status_code == 200
        assert r.json().get("deleted") == 0
