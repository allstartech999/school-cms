package tenant

import (
	"bytes"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
)

var validContainerNameRe = regexp.MustCompile(`^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$`)
var validImageRefRe = regexp.MustCompile(`^[a-zA-Z0-9][a-zA-Z0-9._/:@-]{0,255}$`)

// ContainerSpec describes a dedicated per-school Docker container.
type ContainerSpec struct {
	Slug          string
	ContainerName string
	Image         string
	Network       string
	DataDir       string
	UploadDir     string
	DiskQuotaMB   int
	CPULimit      float64
	MemoryLimitMB int
	Port          int
	Env           map[string]string
}

// ContainerInfo holds the runtime identifiers returned after starting a container.
type ContainerInfo struct {
	ContainerName string
	UpstreamURL   string
}

// ContainerRuntime abstracts container lifecycle management so Docker CLI or fakes can be plugged in.
type ContainerRuntime interface {
	Pull(image string) error
	CreateAndStart(spec ContainerSpec) (ContainerInfo, error)
	Start(name string) error
	Stop(name string) error
	Remove(name string) error
	Status(name string) (string, error)
}

// DockerCLIRuntime manages dedicated tenant containers using the docker CLI.
// Respects DOCKER_HOST so it can target a restricted docker-socket-proxy or remote engine.
type DockerCLIRuntime struct {
	DockerBin    string
	Network      string
	HostDataRoot string
}

// NewDockerRuntimeFromEnv returns a DockerCLIRuntime when DEDICATED_DOCKER_ENABLED is true.
// Returns nil by default so dedicated container execution is strictly opt-in.
func NewDockerRuntimeFromEnv() ContainerRuntime {
	v := strings.ToLower(strings.TrimSpace(os.Getenv("DEDICATED_DOCKER_ENABLED")))
	if v != "true" && v != "1" && v != "yes" {
		return nil
	}
	bin := strings.TrimSpace(os.Getenv("DOCKER_BIN"))
	if bin == "" {
		bin = "docker"
	}
	network := strings.TrimSpace(os.Getenv("DOCKER_NETWORK"))
	if network == "" {
		network = "school-cms-net"
	}
	return &DockerCLIRuntime{
		DockerBin:    bin,
		Network:      network,
		HostDataRoot: strings.TrimSpace(os.Getenv("DEDICATED_HOST_DATA_ROOT")),
	}
}

func (d *DockerCLIRuntime) binary() string {
	if strings.TrimSpace(d.DockerBin) == "" {
		return "docker"
	}
	return d.DockerBin
}

func (d *DockerCLIRuntime) run(args ...string) (string, error) {
	cmd := exec.Command(d.binary(), args...)
	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr
	if err := cmd.Run(); err != nil {
		msg := strings.TrimSpace(stderr.String())
		if msg == "" {
			msg = err.Error()
		}
		return "", fmt.Errorf("docker %s failed: %s", args[0], msg)
	}
	return strings.TrimSpace(stdout.String()), nil
}

// ResolveHostPath maps a local data directory into a host path when DEDICATED_HOST_DATA_ROOT is configured.
func (d *DockerCLIRuntime) ResolveHostPath(localPath string) string {
	if d.HostDataRoot == "" {
		abs, err := filepath.Abs(localPath)
		if err == nil {
			return abs
		}
		return localPath
	}
	return filepath.Join(d.HostDataRoot, filepath.Base(filepath.Dir(localPath)), filepath.Base(localPath))
}

func validateContainerName(name string) error {
	if !validContainerNameRe.MatchString(name) {
		return fmt.Errorf("invalid container name %q", name)
	}
	return nil
}

// Pull fetches the latest image manifest from the registry before recreating a container.
func (d *DockerCLIRuntime) Pull(image string) error {
	if !validImageRefRe.MatchString(image) {
		return fmt.Errorf("invalid container image %q", image)
	}
	_, err := d.run("pull", image)
	return err
}

// CreateAndStart launches a dedicated school-cms container with isolated mounts and resource limits.
func (d *DockerCLIRuntime) CreateAndStart(spec ContainerSpec) (ContainerInfo, error) {
	if err := validateContainerName(spec.ContainerName); err != nil {
		return ContainerInfo{}, err
	}
	if !validImageRefRe.MatchString(spec.Image) {
		return ContainerInfo{}, fmt.Errorf("invalid container image %q", spec.Image)
	}
	port := spec.Port
	if port <= 0 {
		port = 8080
	}
	network := strings.TrimSpace(spec.Network)
	if network == "" {
		network = d.Network
	}
	dataMount := d.ResolveHostPath(spec.DataDir)
	uploadMount := d.ResolveHostPath(spec.UploadDir)

	args := []string{
		"run", "-d",
		"--restart", "unless-stopped",
		"--name", spec.ContainerName,
		"--label", "school-cms.managed=true",
		"--label", "school-cms.tenant=" + spec.Slug,
		"--label", "school-cms.mode=dedicated",
	}
	if network != "" {
		args = append(args, "--network", network)
	}
	if spec.MemoryLimitMB > 0 {
		args = append(args, "--memory", fmt.Sprintf("%dm", spec.MemoryLimitMB))
	}
	if spec.CPULimit > 0 {
		args = append(args, "--cpus", strconv.FormatFloat(spec.CPULimit, 'f', 2, 64))
	}

	args = append(args,
		"-e", "MULTI_TENANT_MODE=false",
		"-e", "DISABLE_SELF_UPDATE=true",
		"-e", "PORT="+strconv.Itoa(port),
		"-e", "DB_TYPE=sqlite",
		"-e", "DB_PATH=/app/data/school-cms.db",
		"-e", "UPLOAD_DIR=/app/uploads",
		"-v", dataMount+":/app/data",
		"-v", uploadMount+":/app/uploads",
	)
	for k, v := range spec.Env {
		if strings.TrimSpace(k) != "" {
			args = append(args, "-e", k+"="+v)
		}
	}
	args = append(args, spec.Image)

	if _, err := d.run(args...); err != nil {
		return ContainerInfo{}, err
	}

	return ContainerInfo{
		ContainerName: spec.ContainerName,
		UpstreamURL:   fmt.Sprintf("http://%s:%d", spec.ContainerName, port),
	}, nil
}

// Start starts a stopped dedicated container.
func (d *DockerCLIRuntime) Start(name string) error {
	if err := validateContainerName(name); err != nil {
		return err
	}
	_, err := d.run("start", name)
	return err
}

// Stop stops a running dedicated container.
func (d *DockerCLIRuntime) Stop(name string) error {
	if err := validateContainerName(name); err != nil {
		return err
	}
	_, err := d.run("stop", name)
	return err
}

// Remove force-removes a dedicated container.
func (d *DockerCLIRuntime) Remove(name string) error {
	if err := validateContainerName(name); err != nil {
		return err
	}
	_, err := d.run("rm", "-f", name)
	return err
}

// Status returns the Docker container state (e.g. "running", "exited", "not_found").
func (d *DockerCLIRuntime) Status(name string) (string, error) {
	if err := validateContainerName(name); err != nil {
		return "", err
	}
	out, err := d.run("inspect", "-f", "{{.State.Status}}", name)
	if err != nil {
		if strings.Contains(strings.ToLower(err.Error()), "no such object") ||
			strings.Contains(strings.ToLower(err.Error()), "no such container") {
			return "not_found", nil
		}
		return "unknown", err
	}
	return out, nil
}
