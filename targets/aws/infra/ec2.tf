data "aws_ssm_parameter" "amazon_linux" {
  count = var.ec2_example ? 1 : 0
  name  = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64"
}

resource "aws_security_group" "ec2_example" {
  count  = var.ec2_example ? 1 : 0
  name   = "${local.name}-ec2-example"
  vpc_id = aws_vpc.main.id

  ingress {
    from_port   = 8080
    to_port     = 8080
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_instance" "example" {
  count                       = var.ec2_example ? 1 : 0
  ami                         = data.aws_ssm_parameter.amazon_linux[0].value
  instance_type               = "t4g.micro"
  subnet_id                   = aws_subnet.public[0].id
  vpc_security_group_ids      = [aws_security_group.ec2_example[0].id]
  associate_public_ip_address = true
  user_data                   = file("${path.module}/ec2-user-data.sh")

  tags = {
    Name = "${local.name}-example"
  }
}
