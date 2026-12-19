"""Regenerate the fixed 3D embedding with umap-learn 0.5.9.post2 and numpy 2.2.6."""
import json
from pathlib import Path
import numpy as np
from umap import UMAP

path = Path("docs/atlas.json")
data = json.loads(path.read_text(encoding="utf8"))
rows = data["rows"]
tags = sorted(data["branches"])

def signature(r):
    return tuple(sorted(r["subtags"]))

groups = sorted({signature(r) for r in rows if r["main"] and r["words"] and r["subtags"]})
vectors = np.array([[tag in g for tag in tags] for g in groups], dtype=np.float32)
# Exact Jaccard neighbours avoid gaps in approximate search for rare tags.
k = min(22, len(vectors))
sizes = vectors.sum(axis=1)
indices = np.empty((len(vectors), k), dtype=np.int32)
distances = np.empty((len(vectors), k), dtype=np.float32)
for start in range(0, len(vectors), 256):
    batch = slice(start, start + 256)
    overlap = vectors[batch] @ vectors.T
    distance = 1 - overlap / (sizes[batch, None] + sizes[None, :] - overlap)
    indices[batch] = np.argsort(distance, axis=1, kind="stable")[:, :k]
    distances[batch] = np.take_along_axis(distance, indices[batch], axis=1)
print("Isolated signatures", int((distances[:, 1] == 1).sum()), flush=True)
model = UMAP(precomputed_knn=(indices, distances, None), disconnection_distance=1.01,
             n_neighbors=k, min_dist=0.22, metric="jaccard", n_components=3,
             random_state=42, n_jobs=1, n_epochs=500)
points = model.fit_transform(vectors)
assert np.isfinite(points).all()
points -= np.median(points, axis=0)
radius = np.linalg.norm(points, axis=1)
print("Groups, radii",len(points),np.percentile(radius,[10,50,80,95,99,100]))
points *= 1.42 / np.percentile(radius, 98)
coords = dict(zip(groups, points))
for r in rows:
    key = signature(r)
    if not key:
        continue
    if key not in coords:
        # Non-canonical records do not move the reference cloud.
        mask = np.array([tag in key for tag in tags])
        sim = (vectors @ mask) / np.maximum(1,np.maximum(vectors,mask).sum(1))
        near = np.argsort(-sim,kind="stable")[:8]
        coords[key] = np.average(points[near],axis=0,weights=sim[near]**2 if sim[near].any() else None)
    r["umap"] = [round(float(v),5) for v in coords[key]]
path.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf8")
