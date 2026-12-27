output "domain" {
  value = aws_cloudfront_distribution.main.domain_name
}

output "jobs_topic_arn" {
  value = aws_sns_topic.jobs.arn
}

output "notes_bucket" {
  value = aws_s3_bucket.notes.bucket
}

output "server_log_group" {
  value = aws_cloudwatch_log_group.server.name
}

output "server_secret" {
  value = aws_secretsmanager_secret.server.name
}
