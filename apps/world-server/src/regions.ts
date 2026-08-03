/** Logical Google Cloud region tags for the ~20-world layout. */
export const REGION_TAGS = [
  "us-central1",
  "us-east1",
  "us-west1",
  "europe-west1",
  "europe-west2",
  "asia-northeast1",
  "asia-southeast1",
  "australia-southeast1",
] as const;

export function regionForWorldIndex(index: number): string {
  return REGION_TAGS[index % REGION_TAGS.length]!;
}
