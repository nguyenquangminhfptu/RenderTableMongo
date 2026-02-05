package org.devnqminh.rendertablemongo.repository;

import org.apache.catalina.User;
import org.springframework.data.mongodb.repository.MongoRepository;
public interface TestMongoConnection extends MongoRepository<User, String> {
}
