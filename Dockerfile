# Orchestration Image for FlowDesk CI/CD
FROM alpine:3.18

# Install dependencies
RUN apk add --no-cache \
    curl \
    git \
    bash \
    nodejs \
    npm \
    python3 \
    py3-pip \
    docker \
    docker-compose \
    terraform \
    ca-certificates

# Install AWS CLI v2
RUN curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip" \
    && unzip awscliv2.zip \
    && ./aws/install \
    && rm -rf awscliv2.zip ./aws

# Set working directory
WORKDIR /app

# Copy scripts and infrastructure
COPY scripts/ /app/scripts/
COPY infrastructure/ /app/infrastructure/

# Make scripts executable
RUN chmod +x /app/scripts/*.sh

# Default command
ENTRYPOINT ["/bin/bash"]
