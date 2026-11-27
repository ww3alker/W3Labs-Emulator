import os
import tempfile


TEST_DATA_DIR = tempfile.mkdtemp(prefix="w3labs-tests-")
os.environ["W3LABS_DATA_DIR"] = TEST_DATA_DIR
os.environ["W3LABS_LOG_LEVEL"] = "warning"
