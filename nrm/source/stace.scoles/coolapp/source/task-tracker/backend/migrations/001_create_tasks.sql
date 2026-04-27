CREATE TABLE IF NOT EXISTS tasks (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(200)    NOT NULL,
  description TEXT,
  priority    ENUM('High', 'Medium', 'Low') NOT NULL DEFAULT 'Medium',
  status      ENUM('To Do', 'In Progress', 'Done') NOT NULL DEFAULT 'To Do',
  assignee    VARCHAR(100),
  due_date    DATE,
  created_by  VARCHAR(100)    NOT NULL,
  created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status   (status),
  INDEX idx_assignee (assignee),
  INDEX idx_priority (priority),
  INDEX idx_due_date (due_date)
);
