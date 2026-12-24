/** The point of a polygon that is closest to a given point. The polygon may have dents. */

type Place = [x: number, y: number];

export function closestInPolygon(corners: Place[], [x, y]: Place): { point: Place; inside: boolean } {
  const sides = corners.map((corner, i): [Place, Place] => [corner, corners[(i + 1) % corners.length]]);
  // A ray to the right crosses the border an odd number of times if it starts inside
  const inside = sides.filter(([[x1, y1], [x2, y2]]) => y1 > y !== y2 > y && x < x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)).length % 2 === 1;
  const near = sides.map(([[x1, y1], [x2, y2]]): Place => {
    const [dx, dy] = [x2 - x1, y2 - y1];
    const share = Math.min(1, Math.max(0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
    return [x1 + share * dx, y1 + share * dy];
  });
  const point = near.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a));
  return inside || Math.hypot(point[0] - x, point[1] - y) < 1e-9 ? { point: [x, y], inside: true } : { point, inside: false };
}
