resource "random_id" "notes_bucket" {
  byte_length = 4
}

resource "aws_s3_bucket" "notes" {
  bucket        = "${local.name}-notes-${random_id.notes_bucket.hex}"
  force_destroy = true
}

data "aws_iam_policy_document" "notes_archive" {
  statement {
    actions   = ["s3:PutObject"]
    resources = ["${aws_s3_bucket.notes.arn}/notes/*"]
  }
}

resource "aws_iam_role_policy" "notes_archive" {
  name   = "notes-archive"
  role   = aws_iam_role.jobs.id
  policy = data.aws_iam_policy_document.notes_archive.json
}
