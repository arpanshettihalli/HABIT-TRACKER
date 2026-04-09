drop database if exists habits;
create database habits;
use habits;
create table user
(id int auto_increment primary key
,name varchar(255) unique not null
,email varchar(255) unique not null
,password varchar(255) not null unique
,created_at timestamp default current_timestamp
);

create table habits
(id int auto_increment primary key
,user_id int not null,name varchar(100) not null,frequency enum("daily","weekly") not null,color varchar(20) not null,created_at timestamp default current_timestamp,foreign key(user_id) references user(id) on delete cascade);

create table completions(id int auto_increment primary key,
habit_id int not null,completed_date date not null,foreign key(habit_id) references habits(id) on delete cascade,unique(habit_id,completed_date));

CREATE TABLE habit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    habit_id INT NOT NULL UNIQUE,
    current_streak INT DEFAULT 0,
    longest_streak INT DEFAULT 0,
    last_completed DATE,

    FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
);
CREATE TABLE weekly_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    week_start DATE NOT NULL,
    total_completed INT DEFAULT 0,
    total_habits INT DEFAULT 0,

    FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
);