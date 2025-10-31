-- Create notifications table for student notifications
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'info', -- 'info', 'warning', 'success', 'error'
    related_assignment_id INTEGER,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notification_user
        FOREIGN KEY (user_id)
        REFERENCES users (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_notification_assignment
        FOREIGN KEY (related_assignment_id)
        REFERENCES assignments (id)
        ON DELETE CASCADE
);

-- Create index for efficient querying
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications (is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications (created_at DESC);

-- Add some sample notifications for testing
INSERT INTO notifications (user_id, title, message, type, related_assignment_id)
SELECT 
    u.id,
    'Welcome to Joineazy!',
    'Start by joining or creating groups and tracking your assignments.',
    'info',
    NULL
FROM users u
WHERE u.role = 'student'
LIMIT 3;

