import unittest

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.fertilizer import router

app = FastAPI()
app.include_router(router)
client = TestClient(app)
BASE = dict(area=1, unit="hectare", zone="dryIntermediate", irrigation="irrigated",
            maturityMonths=3.5, plantingDate="2026-12-01", language="si")


class FertilizerBackendTests(unittest.TestCase):
    def calculate(self, **changes):
        return client.post("/api/fertilizer/calculate", json={**BASE, **changes})

    def test_supported_profiles(self):
        options = client.get("/api/fertilizer/options").json()
        self.assertEqual(len(options["available"]), 10)
        self.assertEqual(len(options["withheld"]), 2)
        for option in options["available"]:
            with self.subTest(profile=option):
                data = self.calculate(zone=option["zone"], irrigation=option["irrigation"],
                                      maturityMonths=option["maturityMonths"]).json()
                actual = {}
                for row in data["schedule"]:
                    for item in row["items"]:
                        actual[item["type"]] = actual.get(item["type"], 0) + item["quantityKg"]
                self.assertEqual(actual, {r["type"]: r["quantityKg"] for r in data["totals"]})

    def test_reference_and_acre(self):
        response = self.calculate()
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["basis"], "generalPublishedSchedule")
        self.assertEqual({r["type"]: r["quantityKg"] for r in body["totals"]},
                         {"urea": 225, "tsp": 55, "mop": 60, "zincSulphate": 5})
        self.assertEqual([r["week"] for r in body["schedule"]], [0, 2, 4, 6, 8])
        self.assertEqual(body["schedule"][1]["plannedDate"], "2026-12-15")
        acre = self.calculate(area=2, unit="acre").json()
        self.assertAlmostEqual(acre["areaInHectares"], .809371, places=6)
        self.assertEqual(acre["totals"][0]["quantityKg"], 182.109)
        self.assertIn("සාමාන්‍ය", body["guidance"][0])

    def test_withheld(self):
        a = self.calculate(zone="wet", irrigation="irrigated", maturityMonths=3.5)
        b = self.calculate(irrigation="rainfed", maturityMonths=4)
        self.assertEqual(a.status_code, 422)
        self.assertEqual(a.json()["detail"]["code"], "sourceInconsistentZincSchedule")
        self.assertEqual(b.status_code, 422)
        self.assertEqual(b.json()["detail"]["code"], "sourceMissingAgeGroup")

    def test_invalid_input(self):
        for changes in [{"area": 0}, {"area": -2}, {"area": True}, {"area": 0.0000001},
                        {"area": 10001}, {"zone": "unknown"}, {"irrigation": "unknown"},
                        {"maturityMonths": 5}, {"unit": "unknown"}, {"plantingDate": "bad"}]:
            with self.subTest(changes=changes):
                self.assertEqual(self.calculate(**changes).status_code, 422)

    def test_optional_date_and_languages(self):
        for language in ["en", "si", "ta"]:
            response = self.calculate(plantingDate=None, language=language)
            self.assertEqual(response.status_code, 200)
            self.assertIsNone(response.json()["schedule"][0]["plannedDate"])
            self.assertEqual(len(response.json()["guidance"]), 4)


if __name__ == "__main__":
    unittest.main()